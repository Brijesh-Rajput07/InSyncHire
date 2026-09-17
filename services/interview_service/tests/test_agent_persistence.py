# LOCATION: services/interview_service/tests/test_agent_persistence.py

"""
M10 Slice 3 integration tests -- tests for `agent_decision_logs` and
`agent_guardrail_logs` persistence (tenant DB, migration `0003_agent_and_process_logs`).

Proves:
  1. Real graph triggers persist structured rows to `agent_decision_logs`.
  2. Guardrail checks persist to `agent_guardrail_logs` in the tenant DB.
  3. `raw_flagged_content` is encrypted at rest (Section 10g) and decrypts cleanly.
  4. Routine PASSED events are sampled according to `passed_sample_rate`, while
     BLOCKED/SANITIZED/FLAGGED events are ALWAYS persisted (100% audit logging).
  5. Human decisions (e.g. REJECTED / EDITED) record `human_override=True` and override details.
  6. A configured `publish` callable actually receives `agent.guardrail_triggered` Kafka events.
"""

from __future__ import annotations

import asyncio
import uuid
from datetime import datetime, timezone

import pytest
from sqlalchemy import select
from sqlalchemy.ext.asyncio import create_async_engine

from shared.db import make_engine, make_session_factory
from interview_service.agent_bridge import AgentBridge
from interview_service.crypto import GuardrailLogCrypto
from interview_service.models import AgentDecisionLog, AgentGuardrailLog, TenantBase
from interview_service.repositories import (
    AgentDecisionLogRepository,
    AgentGuardrailLogRepository,
)
from interview_service.tenant_db import TenantResolver
from agent_service.config import AgentServiceConfig
from agent_service.guardrails import GuardrailService
from agent_service.tools import CandidateQuestion

from .conftest import (
    build_global_test_engine,
    build_test_crypto,
    create_temp_tenant_sqlite_dsn,
    seed_active_tenant,
)


class FakePublisher:
    def __init__(self):
        self.published: list[tuple[str, object]] = []

    async def publish(self, topic: str, event: object):
        self.published.append((topic, event))


async def _setup_test_env():
    crypto = build_test_crypto()
    log_crypto = GuardrailLogCrypto()
    global_engine = build_global_test_engine()
    global_factory = make_session_factory(global_engine)

    from interview_service.models import GlobalBase
    async with global_engine.begin() as conn:
        await conn.run_sync(GlobalBase.metadata.create_all)

    tenant = await seed_active_tenant(global_factory, crypto, subdomain=f"t-{uuid.uuid4().hex[:8]}")
    tenant_resolver = TenantResolver(global_session_factory=global_factory, crypto=crypto)
    return tenant, tenant_resolver, log_crypto


def test_code_analysis_persists_decision_and_guardrail_logs():
    async def _run():
        tenant, resolver, log_crypto = await _setup_test_env()
        publisher = FakePublisher()

        bridge = AgentBridge(
            tenant_resolver=resolver,
            crypto=log_crypto,
            publish=publisher.publish,
            passed_sample_rate=1,  # persist all for full verification
        )

        session_id = uuid.uuid4()
        interviewer_id = uuid.uuid4()
        candidate_id = uuid.uuid4()

        result = await bridge.maybe_trigger_code_analysis(
            session_id=session_id,
            tenant_id=tenant.tenant_id,
            candidate_user_id=candidate_id,
            interviewer_ids=[interviewer_id],
            phase="CODING_ROUND",
            current_code="def solution(nums): return sorted(nums)",
            current_language="python",
            current_question={"test_cases": [{"input": [3, 1, 2], "expected": [1, 2, 3]}]},
        )
        assert result is not None
        assert result.fallback_reason is None

        # Verify DB rows
        db_session, _ = await resolver.get_session_for_tenant_id(tenant.tenant_id)
        async with db_session:
            decision_repo = AgentDecisionLogRepository(db_session)
            decisions = await decision_repo.list_for_session(session_id)
            assert len(decisions) == 1

            d = decisions[0]
            assert d.tenant_id == tenant.tenant_id
            assert d.session_id == session_id
            assert d.agent_name == "code_analysis"
            assert d.trigger_type == "CODE_DIFF_MEANINGFUL"
            assert d.fallback_triggered is False
            assert d.human_override is False
            assert "python" in (d.input_summary or "")
            assert d.output is not None
            assert len(d.guardrail_actions_taken) > 0

            guardrail_repo = AgentGuardrailLogRepository(db_session, crypto=log_crypto)
            g_logs = await guardrail_repo.list_for_session(session_id)
            assert len(g_logs) > 0
            for g in g_logs:
                assert g.tenant_id == tenant.tenant_id
                assert g.session_id == session_id
                assert g.action_taken == "PASSED"
                assert 1 <= g.guardrail_layer <= 5

        # Also verify Kafka publish occurred
        assert len(publisher.published) > 0
        topic, event = publisher.published[0]
        assert topic == "agent.guardrail_triggered"
        assert getattr(event, "session_id", None) == session_id

    asyncio.run(_run())


def test_guardrail_block_always_persists_and_encrypts_flagged_content():
    """Rule 2.2: Contradiction triggers a guardrail BLOCKED action.
    Proves:
      1. fallback_triggered is recorded as True in agent_decision_logs.
      2. BLOCKED action is recorded in agent_guardrail_logs.
      3. raw_flagged_content is encrypted in the DB and decrypts correctly."""
    async def _run():
        tenant, resolver, log_crypto = await _setup_test_env()

        # Build a GuardrailService where output validation triggers fallback
        config = AgentServiceConfig(
            circuit_breaker_max_triggers=3,
            guardrail_debug_log_enabled=False,
        )
        guardrail_service = GuardrailService(config=config)

        bridge = AgentBridge(
            guardrail_service=guardrail_service,
            tenant_resolver=resolver,
            crypto=log_crypto,
            passed_sample_rate=10,  # PASSED events sampled, but BLOCKED must ALWAYS persist
        )

        session_id = uuid.uuid4()

        # Trigger CODE_DIFF_MEANINGFUL with NO test cases provided so sandbox passed_tests == 0.
        # But placeholder code LLM returns correctness_pct = 100.0 (via test graph),
        # tripping Rule 2.2 contradiction (LLM > 80% but sandbox == 0) -> BLOCKED / fallback.
        async def high_correctness_llm(prompt):
            return {"correctness_pct": 100.0}

        bridge._interview_agent_service._graph = type(bridge._interview_agent_service._graph)(
            **{}
        ) if False else bridge._interview_agent_service._graph

        # We directly invoke maybe_trigger_code_analysis where current_question has no test_cases
        # and placeholder returns 50%? Wait, placeholder in agent_bridge returns 50%.
        async def async_copilot(prompt: str) -> str:
            return "hint"

        async def async_report(prompt: str) -> dict:
            return {}

        from agent_service.services import InterviewAgentService
        bridge._interview_agent_service = InterviewAgentService(
            guardrail_service=guardrail_service,
            code_analysis_llm_call=high_correctness_llm,
            copilot_llm_call=async_copilot,
            report_synthesis_llm_call=async_report,
        )

        result = await bridge.maybe_trigger_code_analysis(
            session_id=session_id,
            tenant_id=tenant.tenant_id,
            candidate_user_id=uuid.uuid4(),
            interviewer_ids=[uuid.uuid4()],
            phase="CODING_ROUND",
            current_code="def f(): pass",
            current_language="python",
            current_question=None,  # zero test cases -> sandbox passes 0
        )
        assert result is not None
        assert result.fallback_reason is not None
        assert "sandbox" in result.fallback_reason.lower()

        # Verify DB
        db_session, _ = await resolver.get_session_for_tenant_id(tenant.tenant_id)
        async with db_session:
            decision_repo = AgentDecisionLogRepository(db_session)
            decisions = await decision_repo.list_for_session(session_id)
            assert len(decisions) == 1
            assert decisions[0].fallback_triggered is True

            guardrail_repo = AgentGuardrailLogRepository(db_session, crypto=log_crypto)
            g_logs = await guardrail_repo.list_for_session(session_id)
            blocked_logs = [g for g in g_logs if g.action_taken == "BLOCKED"]
            assert len(blocked_logs) >= 1
            b = blocked_logs[0]
            assert b.guardrail_layer == 2
            assert "2.2" in b.guardrail_rule

            # Directly verify raw_flagged_content encryption at the raw SQL/column level
            raw_sql_result = await db_session.execute(
                select(AgentGuardrailLog.raw_flagged_content).where(AgentGuardrailLog.log_id == b.log_id)
            )
            raw_in_db = raw_sql_result.scalar_one_or_none()
            assert raw_in_db is not None
            # Fernet ciphertexts begin with "gAAAAA"
            assert raw_in_db.startswith("gAAAAA")

            # Verify decryption helper restores readable text
            decrypted = guardrail_repo.decrypt_flagged_content(b)
            assert decrypted is not None
            assert "correctness_pct" in decrypted

    asyncio.run(_run())


def test_sampling_rate_for_passed_events():
    """Verify that routine PASSED events are sampled at 1-in-N rate,
    preventing DB bloat during live typing."""
    async def _run():
        tenant, resolver, log_crypto = await _setup_test_env()

        from interview_service.agent_bridge import CodeUpdateDebouncer

        # Set passed_sample_rate to 4 and disable debouncing interval
        bridge = AgentBridge(
            tenant_resolver=resolver,
            crypto=log_crypto,
            passed_sample_rate=4,
            debouncer=CodeUpdateDebouncer(min_interval_seconds=0, min_char_delta=0),
        )

        session_id = uuid.uuid4()

        # Each valid code update produces 3 PASSED events (layer 1, layer 5 breaker, layer 2 output)
        # Over multiple debounced triggers:
        for i in range(4):
            # Advance debouncer with large char delta
            code = f"def f_{i}():\n    return {i * 100}\n" * 5
            await bridge.maybe_trigger_code_analysis(
                session_id=session_id,
                tenant_id=tenant.tenant_id,
                candidate_user_id=uuid.uuid4(),
                interviewer_ids=[uuid.uuid4()],
                phase="CODING_ROUND",
                current_code=code,
                current_language="python",
                current_question={"test_cases": []},
            )

        db_session, _ = await resolver.get_session_for_tenant_id(tenant.tenant_id)
        async with db_session:
            decision_repo = AgentDecisionLogRepository(db_session)
            decisions = await decision_repo.list_for_session(session_id)
            # All 4 invocations produce a decision log
            assert len(decisions) == 4

            guardrail_repo = AgentGuardrailLogRepository(db_session, crypto=log_crypto)
            g_logs = await guardrail_repo.list_for_session(session_id)
            total_passed_logged = len(bridge.guardrail_service.logged_events)
            # Total events logged in-process is >= 12, but DB has sampled 1-in-4
            assert len(g_logs) < total_passed_logged
            assert len(g_logs) == total_passed_logged // 4

    asyncio.run(_run())


def test_human_decision_persists_override_and_audit():
    """Proves human override decisions (e.g. REJECTED / EDITED) record
    human_override=True, override_reason, and override_by."""
    async def _run():
        tenant, resolver, log_crypto = await _setup_test_env()

        pool = [CandidateQuestion(question_id="q1", title="Binary Search", body="Search", difficulty="medium", topic_tags=["arrays"])]
        bridge = AgentBridge(
            tenant_resolver=resolver,
            crypto=log_crypto,
            question_pool_provider=lambda s: pool,
            passed_sample_rate=1,
        )

        session_id = uuid.uuid4()
        interviewer_id = uuid.uuid4()

        # 1. Staff requests a question
        r1 = await bridge.trigger_question_request(
            session_id=session_id,
            tenant_id=tenant.tenant_id,
            candidate_user_id=uuid.uuid4(),
            interviewer_ids=[interviewer_id],
            phase="CODING_ROUND",
            topic_tags=["arrays"],
        )
        assert r1.awaiting_human_approval is True
        assert r1.human_approval_type == "QUESTION"

        # 2. Staff rejects the suggested question
        r2 = await bridge.resume_human_decision(
            session_id=session_id,
            decision="REJECTED",
            tenant_id=tenant.tenant_id,
            override_by=interviewer_id,
        )
        assert r2.state["human_approved_question"] is False

        # Verify DB logs
        db_session, _ = await resolver.get_session_for_tenant_id(tenant.tenant_id)
        async with db_session:
            decision_repo = AgentDecisionLogRepository(db_session)
            decisions = await decision_repo.list_for_session(session_id)
            assert len(decisions) == 2

            # First decision: question_strategist
            d1 = decisions[0]
            assert d1.trigger_type == "QUESTION_REQUEST"
            assert d1.agent_name == "question_strategist"
            assert d1.human_override is False

            # Second decision: human decision with override
            d2 = decisions[1]
            assert d2.trigger_type == "HUMAN_DECISION"
            assert d2.agent_name == "human_approval"
            assert d2.human_override is True
            assert d2.override_reason == "REJECTED"
            assert d2.override_by == interviewer_id

    asyncio.run(_run())
