# LOCATION: services/agent_service/tests/test_interview_agent_service.py

"""
Tests for `InterviewAgentService` -- the entry point Slice 2 (wiring
`interview_service`'s WebSocket gateway to Graph 1) will call. Proves
state accumulates correctly across multiple `handle_trigger()` calls
for the SAME session (the checkpointer read-modify-write pattern this
service is responsible for), that `resume_after_human_decision`
resumes the exact paused interrupt, and that an unknown session raises
rather than silently returning empty state.
"""

import asyncio
import uuid

import pytest

from agent_service.services import InterviewAgentService, InterviewRunNotFoundError
from agent_service.tools import CandidateQuestion

from .conftest import build_guardrail_service


def _build_service(**overrides):
    guardrail_service = overrides.pop("guardrail_service", None) or build_guardrail_service()

    async def default_code_llm(prompt):
        return {"correctness_pct": 100.0}

    async def default_copilot_llm(prompt):
        return "hint"

    async def default_report_llm(prompt):
        return {
            "dimensions": {"problem_solving": {"score": 4, "evidence_citations": [], "narrative": "Good."}},
            "overall_summary": "Solid.", "overall_recommendation": "YES", "recommendation_rationale": "Consistent.",
        }

    defaults = dict(
        guardrail_service=guardrail_service,
        code_analysis_llm_call=default_code_llm,
        copilot_llm_call=default_copilot_llm,
        report_synthesis_llm_call=default_report_llm,
    )
    defaults.update(overrides)
    return InterviewAgentService(**defaults)


def test_state_accumulates_across_multiple_triggers_for_same_session():
    async def _run():
        service = _build_service()
        session_id = uuid.uuid4()

        r1 = await service.handle_trigger(
            session_id=session_id, tenant_id=None, candidate_user_id=None, interviewer_ids=[],
            phase="CODING_ROUND", trigger="CODE_DIFF_MEANINGFUL",
            last_meaningful_diff="def f(): pass", current_language="python",
            current_question={"test_cases": [{"a": 1}]},
        )
        assert len(r1.state["code_analysis_results"]) == 1

        r2 = await service.handle_trigger(
            session_id=session_id, tenant_id=None, candidate_user_id=None, interviewer_ids=[],
            phase="CODING_ROUND", trigger="CODE_DIFF_MEANINGFUL",
            last_meaningful_diff="def g(): pass", current_language="python",
            current_question={"test_cases": [{"a": 1}]},
        )
        # Second invocation's result must include BOTH analyses -- proof
        # the service reads prior checkpointed state before invoking.
        assert len(r2.state["code_analysis_results"]) == 2

    asyncio.run(_run())


def test_resume_after_human_decision_approves_question():
    async def _run():
        pool = [CandidateQuestion(question_id="q1", title="Two Sum", body="b", difficulty="medium", topic_tags=["arrays"])]
        service = _build_service(question_pool_provider=lambda state: pool)
        session_id = uuid.uuid4()

        r1 = await service.handle_trigger(
            session_id=session_id, tenant_id=None, candidate_user_id=None, interviewer_ids=[],
            phase="CODING_ROUND", trigger="QUESTION_REQUEST",
        )
        assert r1.awaiting_human_approval is True
        assert r1.human_approval_type == "QUESTION"

        r2 = await service.resume_after_human_decision(session_id=session_id, decision="APPROVED")
        assert r2.state["human_approved_question"] is True
        assert r2.awaiting_human_approval is False

    asyncio.run(_run())


def test_resume_unknown_session_raises():
    async def _run():
        service = _build_service()
        with pytest.raises(InterviewRunNotFoundError):
            await service.resume_after_human_decision(session_id=uuid.uuid4(), decision="APPROVED")

    asyncio.run(_run())


def test_get_state_returns_none_for_unknown_session():
    async def _run():
        service = _build_service()
        result = await service.get_state(uuid.uuid4())
        assert result is None

    asyncio.run(_run())


def test_get_state_returns_current_snapshot_after_a_trigger():
    async def _run():
        service = _build_service()
        session_id = uuid.uuid4()
        await service.handle_trigger(
            session_id=session_id, tenant_id=None, candidate_user_id=None, interviewer_ids=[],
            phase="CODING_ROUND", trigger="CODE_DIFF_MEANINGFUL",
            last_meaningful_diff="pass", current_language="python", current_question={"test_cases": [{"a": 1}]},
        )
        snapshot = await service.get_state(session_id)
        assert snapshot is not None
        assert len(snapshot["code_analysis_results"]) == 1

    asyncio.run(_run())


def test_first_ever_trigger_builds_fresh_state_with_given_identity():
    async def _run():
        service = _build_service()
        session_id, tenant_id, candidate_id = uuid.uuid4(), uuid.uuid4(), uuid.uuid4()
        interviewer_id = uuid.uuid4()

        result = await service.handle_trigger(
            session_id=session_id, tenant_id=tenant_id, candidate_user_id=candidate_id,
            interviewer_ids=[interviewer_id], phase="WAITING", trigger=None,
        )
        assert result.state["tenant_id"] == str(tenant_id)
        assert result.state["candidate_user_id"] == str(candidate_id)
        assert result.state["interviewer_ids"] == [str(interviewer_id)]

    asyncio.run(_run())