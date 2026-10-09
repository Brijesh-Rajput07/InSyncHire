from __future__ import annotations

import asyncio
import json
import logging
import time
from dataclasses import dataclass, field
from typing import Any, Callable

import httpx

from .config import GatewayConfig, load_config, resolve_keys
from .errors import LLMBadRequestError, LLMUnavailableError
from .health import HealthTracker, Slot
from .router import Router, SlotRef

logger = logging.getLogger("insynchire_llm")


@dataclass
class LLMResult:
    text: str
    model: str
    key_id: str
    attempts: int
    latency_ms: int
    usage: dict = field(default_factory=dict)


class LLMGateway:
    def __init__(
        self,
        config: GatewayConfig | None = None,
        *,
        keys: list[tuple[str, str]] | None = None,
        client: httpx.AsyncClient | None = None,
        clock: Callable[[], float] = time.monotonic,
    ):
        self.config = config or load_config()
        self._keys = keys if keys is not None else resolve_keys(self.config)
        if not self._keys:
            raise LLMUnavailableError(
                "No Groq API keys found. Set the env vars listed in key_env_vars."
            )
        self._secrets = dict(self._keys)
        self.health = HealthTracker(
            clock=clock,
            default_cooldown=self.config.default_cooldown_seconds,
            failure_threshold=self.config.failure_threshold,
            failure_cooldown=self.config.failure_cooldown_seconds,
            token_buffer=self.config.token_buffer,
        )
        self.router = Router(self.config, [k for k, _ in self._keys], self.health)
        self._client = client or httpx.AsyncClient(timeout=self.config.timeout_seconds)
        self._owns_client = client is None
        self._sems: dict[Slot, asyncio.Semaphore] = {}
        self._url = f"{self.config.base_url.rstrip('/')}/chat/completions"

    async def aclose(self) -> None:
        if self._owns_client:
            await self._client.aclose()

    def _sem(self, slot: Slot) -> asyncio.Semaphore:
        if slot not in self._sems:
            self._sems[slot] = asyncio.Semaphore(self.config.max_concurrency_per_slot)
        return self._sems[slot]

    async def chat(
        self,
        profile: str,
        messages: list[dict[str, str]],
        *,
        json_mode: bool = False,
        max_tokens: int | None = None,
        temperature: float | None = None,
    ) -> LLMResult:
        pcfg = self.config.profiles[profile]
        max_out = max_tokens or pcfg.max_tokens
        est_tokens = sum(len(m["content"]) for m in messages) // 3 + max_out
        plan = self.router.plan(profile, est_tokens)
        attempts = 0

        for ref in plan:
            if attempts >= self.config.max_attempts:
                break
            attempts += 1
            result = await self._try(ref, messages, json_mode, max_out,
                                     pcfg.temperature if temperature is None else temperature, attempts)
            if result is not None:
                return result

        logger.warning(
            "llm exhausted profile=%s attempts=%d health=%s", profile, attempts, self.health.snapshot()
        )
        raise LLMUnavailableError(f"No usable model for profile '{profile}' after {attempts} attempt(s)")

    async def _try(
        self, ref: SlotRef, messages, json_mode: bool, max_out: int, temperature: float, attempt: int
    ) -> LLMResult | None:
        body: dict[str, Any] = {
            "model": ref.model, "messages": messages, "temperature": temperature, "max_tokens": max_out,
        }
        if json_mode:
            body["response_format"] = {"type": "json_object"}
        body.update(self.config.model_options.get(ref.model, {}))

        started = time.monotonic()
        try:
            async with self._sem(ref.slot):
                response = await self._client.post(
                    self._url,
                    headers={"Authorization": f"Bearer {self._secrets[ref.key_id]}"},
                    json=body,
                )
        except (httpx.TimeoutException, httpx.TransportError) as exc:
            self.health.record_failure(ref.slot)
            logger.warning("llm transport error model=%s key=%s err=%s", ref.model, ref.key_id, type(exc).__name__)
            return None

        latency = time.monotonic() - started
        status = response.status_code
        logger.info("llm model=%s key=%s status=%s latency_ms=%d attempt=%d",
                    ref.model, ref.key_id, status, int(latency * 1000), attempt)

        if status == 200:
            data = response.json()
            text = (data.get("choices") or [{}])[0].get("message", {}).get("content") or ""
            if not text.strip():
                self.health.record_failure(ref.slot)  # e.g. reasoning used all tokens
                return None
            self.health.record_success(ref.slot, latency, response.headers)
            return LLMResult(text, ref.model, ref.key_id, attempt, int(latency * 1000), data.get("usage") or {})
        if status == 429:
            try:
                retry_after = float(response.headers.get("retry-after", ""))
            except ValueError:
                retry_after = None
            self.health.record_rate_limit(ref.slot, retry_after)
            return None
        if status in (401, 403):
            self.health.disable_key(ref.key_id)
            return None
        if status in (404, 410):
            self.health.disable_model(ref.model)
            return None
        if status == 413:
            self.health.record_failure(ref.slot)  # too large for this model; try next
            return None
        if status >= 500 or status == 408:
            self.health.record_failure(ref.slot)
            return None
        raise LLMBadRequestError(f"Groq rejected the request (status {status}) for model {ref.model}")
