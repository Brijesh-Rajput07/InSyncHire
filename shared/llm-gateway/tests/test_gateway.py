import asyncio
import json
import logging
import os
import time
from collections import Counter

import httpx
import pytest

from insynchire_llm import (
    GatewayConfig,
    LLMGateway,
    LLMUnavailableError,
    ProfileConfig,
    load_config,
    make_json_llm_call,
    make_text_llm_call,
)


def cfg(tiers, max_attempts=6, key_env_vars=("K1",)):
    return GatewayConfig(
        base_url="https://x/v1",
        timeout_seconds=5,
        max_attempts=max_attempts,
        key_env_vars=key_env_vars,
        profiles={"p": ProfileConfig("p", tiers)},
    )


def ok(model="m", content="hi"):
    return httpx.Response(
        200,
        json={"choices": [{"message": {"content": content}}], "usage": {"total_tokens": 10}},
    )


def gateway(tiers, handler, keys=(("K1", "s1"),), **kw):
    client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    key_env_vars = tuple(k for k, _ in keys)
    return LLMGateway(cfg(tiers, key_env_vars=key_env_vars, **kw), keys=list(keys), client=client)


MSG = [{"role": "user", "content": "hello"}]


# -----------------------------------------------------------------------------
# Core Router & Gateway Tests
# -----------------------------------------------------------------------------

def test_first_request_on_target_then_round_robin():
    seen = []

    def handler(req):
        seen.append(json.loads(req.content)["model"])
        return ok()

    async def run():
        gw = gateway((("A", "B"),), handler)
        for _ in range(3):
            await gw.chat("p", MSG)

    asyncio.run(run())
    assert seen == ["A", "B", "A"]


def test_429_falls_to_next_model_and_cools_down_the_limited_one():
    seen = []

    def handler(req):
        model = json.loads(req.content)["model"]
        seen.append(model)
        if model == "A":
            return httpx.Response(429, headers={"retry-after": "60"})
        return ok()

    async def run():
        gw = gateway((("A", "B"),), handler)
        first = await gw.chat("p", MSG)
        await gw.chat("p", MSG)
        return first

    first = asyncio.run(run())
    assert first.model == "B" and first.attempts == 2
    assert seen == ["A", "B", "B"]  # A skipped while cooling down


def test_escalates_to_next_tier():
    def handler(req):
        model = json.loads(req.content)["model"]
        return httpx.Response(429, headers={"retry-after": "60"}) if model == "A" else ok()

    result = asyncio.run(gateway((("A",), ("B",)), handler).chat("p", MSG))
    assert result.model == "B"


def test_all_exhausted_raises():
    def handler(req):
        return httpx.Response(429, headers={"retry-after": "60"})

    with pytest.raises(LLMUnavailableError):
        asyncio.run(gateway((("A",), ("B",)), handler).chat("p", MSG))


def test_401_disables_that_key_and_uses_the_other():
    def handler(req):
        if req.headers["authorization"] == "Bearer s1":
            return httpx.Response(401)
        return ok()

    async def run():
        gw = gateway((("A",),), handler, keys=(("K1", "s1"), ("K2", "s2")))
        return await gw.chat("p", MSG)

    assert asyncio.run(run()).key_id == "K2"


def test_empty_content_counts_as_failure_and_tries_next():
    def handler(req):
        if json.loads(req.content)["model"] == "A":
            return httpx.Response(200, json={"choices": [{"message": {"content": ""}}]})
        return ok()

    assert asyncio.run(gateway((("A", "B"),), handler).chat("p", MSG)).model == "B"


def test_make_json_llm_call_returns_dict_on_success():
    def handler(req):
        return httpx.Response(
            200,
            json={"choices": [{"message": {"content": '{"score": 42}'}}], "usage": {}},
        )

    gw = gateway((("A",),), handler)
    call = make_json_llm_call(gw, "p", "system prompt")
    res = asyncio.run(call("user prompt"))
    assert res == {"score": 42}


def test_make_json_llm_call_returns_empty_dict_on_unavailable():
    def handler(req):
        return httpx.Response(429, headers={"retry-after": "60"})

    gw = gateway((("A",),), handler)
    call = make_json_llm_call(gw, "p", "system prompt")
    res = asyncio.run(call("user prompt"))
    assert res == {}


def test_make_text_llm_call_returns_text_on_success():
    def handler(req):
        return httpx.Response(
            200,
            json={"choices": [{"message": {"content": "  hello world  "}}], "usage": {}},
        )

    gw = gateway((("A",),), handler)
    call = make_text_llm_call(gw, "p", "system prompt")
    res = asyncio.run(call("user prompt"))
    assert res == "hello world"


def test_make_text_llm_call_raises_on_unavailable():
    def handler(req):
        return httpx.Response(429, headers={"retry-after": "60"})

    gw = gateway((("A",),), handler)
    call = make_text_llm_call(gw, "p", "system prompt")
    with pytest.raises(LLMUnavailableError):
        asyncio.run(call("user prompt"))


# -----------------------------------------------------------------------------
# Prompt B3.1 Explicit Behavioral Verification Tests (a) through (f)
# -----------------------------------------------------------------------------

def test_first_request_goes_to_tier_0_slot_0():
    """(a) first request goes to tier 0 slot 0."""
    calls = []

    def handler(req):
        calls.append((json.loads(req.content)["model"], req.headers.get("authorization")))
        return ok()

    # Tier 0 has ("T0_M0", "T0_M1"), Tier 1 has ("T1_M0",)
    gw = gateway(
        (("T0_M0", "T0_M1"), ("T1_M0",)),
        handler,
        keys=(("K1", "secret1"), ("K2", "secret2")),
    )
    res = asyncio.run(gw.chat("p", MSG))

    assert res.model == "T0_M0"
    assert res.key_id == "K1"
    assert calls[0] == ("T0_M0", "Bearer secret1")


def test_429_on_model_a_makes_next_request_use_model_b_on_same_key():
    """(b) a 429 on model A makes the next request use model B on the SAME key."""
    calls = []

    def handler(req):
        model = json.loads(req.content)["model"]
        auth = req.headers.get("authorization")
        calls.append((model, auth))
        if model == "A":
            return httpx.Response(429, headers={"retry-after": "60"})
        return ok()

    gw = gateway((("A", "B"),), handler, keys=(("K1", "secret1"),))

    # Request 1 encounters 429 on model A and falls back to model B on key K1
    res1 = asyncio.run(gw.chat("p", MSG))
    assert res1.model == "B"
    assert res1.key_id == "K1"

    # Next request skips cooling-down model A and uses model B on the SAME key K1
    res2 = asyncio.run(gw.chat("p", MSG))
    assert res2.model == "B"
    assert res2.key_id == "K1"

    # Verified: model A with secret1, then fallback model B with secret1, then next request model B with secret1
    assert calls == [("A", "Bearer secret1"), ("B", "Bearer secret1"), ("B", "Bearer secret1")]


def test_key_a_401_makes_key_b_used():
    """(c) key A 401 -> key B is used."""
    attempts = []

    def handler(req):
        auth = req.headers.get("authorization")
        attempts.append(auth)
        if auth == "Bearer secret_a":
            return httpx.Response(401)
        return ok()

    gw = gateway(
        (("A",),),
        handler,
        keys=(("KEY_A", "secret_a"), ("KEY_B", "secret_b")),
    )
    res = asyncio.run(gw.chat("p", MSG))

    assert res.key_id == "KEY_B"
    assert attempts == ["Bearer secret_a", "Bearer secret_b"]


def test_every_tier_exhausted_raises_unavailable_and_json_adapter_returns_empty():
    """(d) every tier exhausted raises LLMUnavailableError and the json adapter returns {} so the existing guardrail fallback fires."""
    def handler(req):
        return httpx.Response(429, headers={"retry-after": "60"})

    gw = gateway((("T0_M0",), ("T1_M0",)), handler, keys=(("K1", "s1"),))

    # Direct chat raises LLMUnavailableError
    with pytest.raises(LLMUnavailableError) as exc_info:
        asyncio.run(gw.chat("p", MSG))
    assert "No usable model for profile 'p'" in str(exc_info.value)

    # JSON adapter catches LLMUnavailableError and returns {}
    json_caller = make_json_llm_call(gw, "p", "System prompt")
    json_result = asyncio.run(json_caller("Candidate prompt"))
    assert json_result == {}


def test_logs_never_contain_api_key_auth_header_or_prompt_text(caplog):
    """(e) logs never contain the API key, Authorization header or prompt text (caplog assertion)."""
    secret_key = "gsk_CONFIDENTIAL_KEY_998877665544"
    sensitive_prompt = "CONFIDENTIAL_CANDIDATE_DATA_SCORE_100_DO_NOT_LEAK"

    def handler(req):
        return ok(content="Evaluation completed successfully")

    gw = gateway(
        (("A",),),
        handler,
        keys=(("GROQ_API_KEY_1", secret_key),),
    )

    with caplog.at_level(logging.DEBUG):
        res = asyncio.run(
            gw.chat("p", [{"role": "user", "content": sensitive_prompt}])
        )

    assert res.text == "Evaluation completed successfully"

    all_logs = caplog.text
    # 1. API key secret must never appear
    assert secret_key not in all_logs
    # 2. Authorization header keyword and Bearer keyword must never appear in logs
    assert "Authorization" not in all_logs
    assert "Bearer" not in all_logs
    # 3. Prompt text / candidate data must never appear in logs
    assert sensitive_prompt not in all_logs
    # 4. Only permitted fields appear: model, key_id (env var NAME), status, latency_ms, attempt
    assert "model=A" in all_logs
    assert "key=GROQ_API_KEY_1" in all_logs
    assert "status=200" in all_logs
    assert "latency_ms=" in all_logs
    assert "attempt=1" in all_logs


def test_round_robin_splits_100_sequential_requests_within_plus_minus_1_across_slots():
    """(f) round robin splits 100 sequential requests within +-1 across slots."""
    received = []

    def handler(req):
        model = json.loads(req.content)["model"]
        auth = req.headers.get("authorization")
        received.append((model, auth))
        return ok()

    # 2 slots: (Slot 0: M1 x K1), (Slot 1: M2 x K1)
    gw2 = gateway((("M1", "M2"),), handler, keys=(("K1", "s1"),))
    for _ in range(100):
        asyncio.run(gw2.chat("p", MSG))

    counts2 = Counter(received)
    assert counts2[("M1", "Bearer s1")] == 50
    assert counts2[("M2", "Bearer s1")] == 50
    diff2 = abs(counts2[("M1", "Bearer s1")] - counts2[("M2", "Bearer s1")])
    assert diff2 <= 1

    # 3 slots: (M1 x K1), (M2 x K1), (M3 x K1) -> 100 requests split 34, 33, 33
    received.clear()
    gw3 = gateway((("M1", "M2", "M3"),), handler, keys=(("K1", "s1"),))
    for _ in range(100):
        asyncio.run(gw3.chat("p", MSG))

    counts3 = Counter(received)
    vals = list(counts3.values())
    assert max(vals) - min(vals) <= 1
    assert sum(vals) == 100


# -----------------------------------------------------------------------------
# Live Smoke Test (skipped unless GROQ_API_KEY_1 is set)
# -----------------------------------------------------------------------------

@pytest.mark.skipif(
    not os.getenv("GROQ_API_KEY_1"),
    reason="GROQ_API_KEY_1 is not set in environment; skipping live smoke test",
)
def test_live_smoke_test(capsys):
    """Run ONE live smoke test (skipped unless GROQ_API_KEY_1 is set):
    a 1-line prompt through each profile; print profile, model used, latency. Never print the key.
    """
    config = load_config()
    gw = LLMGateway(config)

    prompt = [{"role": "user", "content": "Respond with the single word: OK"}]

    print("\n--- Live Smoke Test Results ---")
    for profile in ("fast", "balanced", "quality", "narrative"):
        started = time.monotonic()
        result = asyncio.run(gw.chat(profile, prompt))
        duration = int((time.monotonic() - started) * 1000)

        # Print profile, model used, latency. Never print the key.
        print(f"Profile: {profile:<10} | Model: {result.model:<28} | Latency: {result.latency_ms}ms (Round-trip: {duration}ms)")
        assert result.text.strip()
        assert result.model
