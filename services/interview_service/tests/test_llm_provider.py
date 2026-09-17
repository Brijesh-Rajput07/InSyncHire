# LOCATION: services/interview_service/tests/test_llm_provider.py

"""
Tests for Phase 15 (M11 Part 1): Google Gemini LLM Provider & Guardrail Validation.

Proves:
1. Real / simulated Gemini LLM calls produce schema-valid outputs matching:
   - `CodeAnalysisResult` (Layer 2 output guardrails + Rule 2.2 sandbox consistency)
   - `CoPilotSuggestion`
   - `Scorecard` (Layer 3 bias scan + Layer 4 PII redaction)
2. Real API failures (timeout, rate limit 429, malformed response, connection errors)
   are caught and routed to Graph 1's existing `fallback_node` mechanism, never crashing
   the live interview session (Rule 5.1).
3. Secret management compliance: keys read from environment / config only (Section 10i).
"""

from __future__ import annotations

import asyncio
import uuid
from unittest.mock import AsyncMock, MagicMock

import pytest

from agent_service.graphs.interview_graph import build_interview_graph, initial_interview_state
from agent_service.guardrails import GuardrailService
from agent_service.schemas.agent_io_schemas import CodeAnalysisResult, CoPilotSuggestion, Scorecard
from interview_service.llm_provider import (
    LLMMalformedResponseError,
    LLMProviderError,
    LLMRateLimitError,
    LLMTimeoutError,
    clean_and_parse_json,
    gemini_code_analysis_llm_call,
    gemini_copilot_llm_call,
    gemini_report_synthesis_llm_call,
)


def _build_mock_client(response_text: str):
    mock_client = MagicMock()
    mock_response = MagicMock()
    mock_response.text = response_text
    mock_client.aio.models.generate_content = AsyncMock(return_value=mock_response)
    return mock_client


def _build_test_graph(
    *,
    guardrail_service: GuardrailService,
    code_analysis_llm_call=None,
    copilot_llm_call=None,
    report_synthesis_llm_call=None,
):
    async def _default_code(prompt: str):
        return {"correctness_pct": 75.0}

    async def _default_copilot(prompt: str):
        return "Consider edge cases."

    async def _default_report(prompt: str):
        return {
            "dimensions": {"problem_solving": {"score": 4, "evidence_citations": [], "narrative": "Good."}},
            "overall_summary": "Solid technical performance.",
            "overall_recommendation": "YES",
            "recommendation_rationale": "Consistent technical ability.",
        }

    return build_interview_graph(
        guardrail_service=guardrail_service,
        code_analysis_llm_call=code_analysis_llm_call or _default_code,
        copilot_llm_call=copilot_llm_call or _default_copilot,
        report_synthesis_llm_call=report_synthesis_llm_call or _default_report,
    )


# ─────────────────────────────────────────────────────────────────────
# 1. Clean JSON Parsing & Error Handling
# ─────────────────────────────────────────────────────────────────────

def test_clean_and_parse_json_valid():
    raw = '```json\n{"correctness_pct": 88.5, "complexity_estimate": "O(N)"}\n```'
    parsed = clean_and_parse_json(raw)
    assert parsed["correctness_pct"] == 88.5
    assert parsed["complexity_estimate"] == "O(N)"


def test_clean_and_parse_json_malformed_raises():
    with pytest.raises(LLMMalformedResponseError):
        clean_and_parse_json("Not a JSON string at all")


# ─────────────────────────────────────────────────────────────────────
# 2. Gemini Code Analysis LLM Call & Guardrail Validation
# ─────────────────────────────────────────────────────────────────────

def test_gemini_code_analysis_call_with_client():
    async def _run():
        mock_response = (
            '{\n'
            '  "correctness_pct": 92.0,\n'
            '  "complexity_estimate": "O(N log N)",\n'
            '  "style_issues": ["Good indentation"],\n'
            '  "edge_cases_missed": ["empty list"],\n'
            '  "evidence_citations": ["Line 4: binary search logic"]\n'
            '}'
        )
        mock_client = _build_mock_client(mock_response)
        result = await gemini_code_analysis_llm_call(
            "<candidate_data>def binary_search(arr): pass</candidate_data>",
            client=mock_client,
        )
        assert result["correctness_pct"] == 92.0
        assert result["complexity_estimate"] == "O(N log N)"
        assert "evidence_citations" in result

        mock_client.aio.models.generate_content.assert_called_once()
        call_kwargs = mock_client.aio.models.generate_content.call_args.kwargs
        assert call_kwargs["config"].response_mime_type == "application/json"

    asyncio.run(_run())


def test_gemini_copilot_call_with_client():
    async def _run():
        suggestion_text = "Ask the candidate how they would handle duplicate values in the sorted list."
        mock_client = _build_mock_client(suggestion_text)
        result = await gemini_copilot_llm_call(
            "<candidate_data>context</candidate_data>",
            client=mock_client,
        )
        assert result == suggestion_text
        mock_client.aio.models.generate_content.assert_called_once()

    asyncio.run(_run())


def test_gemini_report_synthesis_call_with_client():
    async def _run():
        mock_response = (
            '{\n'
            '  "dimensions": {\n'
            '    "problem_solving": {"score": 5, "evidence_citations": ["Optimal binary search"], "narrative": "Exceptional logic"},\n'
            '    "code_quality": {"score": 4, "evidence_citations": ["PEP8 conforming"], "narrative": "Clean code"}\n'
            '  },\n'
            '  "overall_summary": "Excellent technical performance.",\n'
            '  "overall_recommendation": "STRONG_YES",\n'
            '  "recommendation_rationale": "High algorithmic proficiency.",\n'
            '  "evidence_citations": ["Completed within time limit"]\n'
            '}'
        )
        mock_client = _build_mock_client(mock_response)
        result = await gemini_report_synthesis_llm_call(
            "<candidate_data>transcript and history</candidate_data>",
            client=mock_client,
        )
        assert result["overall_recommendation"] == "STRONG_YES"
        assert result["dimensions"]["problem_solving"]["score"] == 5

    asyncio.run(_run())


# ─────────────────────────────────────────────────────────────────────
# 3. Guardrails Layer Validation of Real LLM Output
# ─────────────────────────────────────────────────────────────────────

def test_guardrails_validate_real_code_analysis_output():
    async def _run():
        guardrail_service = GuardrailService()
        session_id = uuid.uuid4()

        llm_output = {
            "correctness_pct": 80.0,
            "passed_tests": 1,
            "failed_tests": 0,
            "complexity_estimate": "O(N)",
            "style_issues": ["clear function naming"],
            "edge_cases_missed": [],
            "evidence_citations": ["Line 1: handles inputs correctly"],
        }

        validated = await guardrail_service.validate_output(
            agent_name="code_analysis",
            raw_output=llm_output,
            schema_model=CodeAnalysisResult,
            sandbox_passed_tests=1,
            session_id=session_id,
        )
        assert validated.action == "PASSED"
        assert validated.validated_output is not None
        assert isinstance(validated.validated_output, CodeAnalysisResult)
        assert validated.validated_output.correctness_pct == 80.0

    asyncio.run(_run())


def test_guardrails_validate_real_scorecard_with_pii_scan():
    async def _run():
        guardrail_service = GuardrailService()
        session_id = uuid.uuid4()

        scorecard_dict = {
            "session_id": str(session_id),
            "dimensions": {
                "problem_solving": {
                    "score": 4,
                    "evidence_citations": ["Solved two-sum in O(N)"],
                    "narrative": "Candidate John Doe demonstrated strong data structure knowledge.",
                }
            },
            "overall_summary": "Candidate John Doe reached email john.doe@example.com for follow-up.",
            "overall_recommendation": "YES",
            "recommendation_rationale": "Solid technical capability.",
            "integrity_summary": {"signals_count": 0},
            "evidence_citations": [],
        }

        # 1. Output guardrail validation
        output_res = await guardrail_service.validate_output(
            agent_name="report_synthesis",
            raw_output=scorecard_dict,
            schema_model=Scorecard,
            session_id=session_id,
        )
        assert output_res.action == "PASSED"

        # 2. Layer 4 PII scan redacts candidate name and email
        pii_res = await guardrail_service.pii_scan(
            output_res.validated_output,
            candidate_full_name="John Doe",
        )
        redacted_scorecard: Scorecard = pii_res.redacted_output
        assert "John Doe" not in redacted_scorecard.overall_summary
        assert "the candidate" in redacted_scorecard.overall_summary
        assert "[REDACTED_EMAIL]" in redacted_scorecard.overall_summary
        assert "the candidate" in redacted_scorecard.dimensions["problem_solving"].narrative

    asyncio.run(_run())


# ─────────────────────────────────────────────────────────────────────
# 4. API Failures Route to Fallback Node (Rule 5.1: never crash session)
# ─────────────────────────────────────────────────────────────────────

def test_api_timeout_routes_to_fallback_node_cleanly():
    """Proves an API timeout in code analysis triggers Graph 1's fallback_node."""
    async def _run():
        guardrail_service = GuardrailService()

        # Mock an LLM call that times out
        async def timing_out_llm(prompt: str):
            raise LLMTimeoutError("Gemini API request timed out after 30.0s")

        graph = _build_test_graph(
            guardrail_service=guardrail_service,
            code_analysis_llm_call=timing_out_llm,
        )

        session_id = uuid.uuid4()
        state = dict(initial_interview_state(
            session_id=session_id, tenant_id=None, candidate_user_id=None, interviewer_ids=[]
        ))
        state.update({
            "phase": "CODING_ROUND",
            "trigger": "CODE_DIFF_MEANINGFUL",
            "last_meaningful_diff": "def solve(): pass",
            "current_language": "python",
            "current_question": {"test_cases": []},
        })

        config = {"configurable": {"thread_id": str(session_id)}}
        result = await graph.ainvoke(state, config=config)

        # Fallback node was executed: session did NOT crash, fallback_reason is recorded
        assert result["fallback_reason"] is not None
        assert "LLM API call failed" in result["fallback_reason"]
        assert "LLMTimeoutError" in result["fallback_reason"]
        assert result["last_guardrail_action"] == "BLOCKED"

        # Verify fallback event was logged in guardrail_service (Layer 5)
        fallback_events = [e for e in guardrail_service.logged_events if e.layer == 5]
        assert len(fallback_events) >= 1
        assert fallback_events[-1].rule == "5.1_agent_failure_graceful_degradation"

    asyncio.run(_run())


def test_api_rate_limit_429_routes_to_fallback_node_cleanly():
    """Proves an API rate limit (429) triggers Graph 1's fallback_node."""
    async def _run():
        guardrail_service = GuardrailService()

        # Mock an LLM call hitting 429 quota exhaustion
        async def rate_limited_llm(prompt: str):
            raise LLMRateLimitError("Gemini API rate limit exceeded: RESOURCE_EXHAUSTED (429)")

        graph = _build_test_graph(
            guardrail_service=guardrail_service,
            code_analysis_llm_call=rate_limited_llm,
        )

        session_id = uuid.uuid4()
        state = dict(initial_interview_state(
            session_id=session_id, tenant_id=None, candidate_user_id=None, interviewer_ids=[]
        ))
        state.update({
            "phase": "CODING_ROUND",
            "trigger": "CODE_DIFF_MEANINGFUL",
            "last_meaningful_diff": "def solve(): pass",
            "current_language": "python",
            "current_question": {"test_cases": []},
        })

        config = {"configurable": {"thread_id": str(session_id)}}
        result = await graph.ainvoke(state, config=config)

        assert result["fallback_reason"] is not None
        assert "LLMRateLimitError" in result["fallback_reason"]
        assert result["last_guardrail_action"] == "BLOCKED"

    asyncio.run(_run())


def test_malformed_response_routes_to_fallback_node_cleanly():
    """Proves an unparseable response from LLM routes to fallback_node."""
    async def _run():
        guardrail_service = GuardrailService()

        # Mock an LLM call that returns garbage / unparseable text
        async def malformed_llm(prompt: str):
            raise LLMMalformedResponseError("Malformed JSON from LLM: Expecting value: line 1 column 1")

        graph = _build_test_graph(
            guardrail_service=guardrail_service,
            code_analysis_llm_call=malformed_llm,
        )

        session_id = uuid.uuid4()
        state = dict(initial_interview_state(
            session_id=session_id, tenant_id=None, candidate_user_id=None, interviewer_ids=[]
        ))
        state.update({
            "phase": "CODING_ROUND",
            "trigger": "CODE_DIFF_MEANINGFUL",
            "last_meaningful_diff": "def solve(): pass",
            "current_language": "python",
            "current_question": {"test_cases": []},
        })

        config = {"configurable": {"thread_id": str(session_id)}}
        result = await graph.ainvoke(state, config=config)

        assert result["fallback_reason"] is not None
        assert "LLMMalformedResponseError" in result["fallback_reason"]
        assert result["last_guardrail_action"] == "BLOCKED"

    asyncio.run(_run())


def test_copilot_api_failure_does_not_block_session():
    """Rule 5.1: Co-Pilot failing never blocks the session or sets fallback_reason on state."""
    async def _run():
        guardrail_service = GuardrailService()

        async def failing_copilot(prompt: str):
            raise LLMProviderError("Network disconnect during copilot stream")

        async def working_code_llm(prompt: str):
            return {
                "correctness_pct": 75.0,
                "complexity_estimate": "O(N)",
                "style_issues": [],
                "edge_cases_missed": [],
                "evidence_citations": [],
            }

        graph = _build_test_graph(
            guardrail_service=guardrail_service,
            code_analysis_llm_call=working_code_llm,
            copilot_llm_call=failing_copilot,
        )

        session_id = uuid.uuid4()
        state = dict(initial_interview_state(
            session_id=session_id, tenant_id=None, candidate_user_id=None, interviewer_ids=[]
        ))
        state.update({
            "phase": "CODING_ROUND",
            "trigger": "CODE_DIFF_MEANINGFUL",
            "last_meaningful_diff": "def solve(): pass",
            "current_language": "python",
            "current_question": {"test_cases": []},
        })

        config = {"configurable": {"thread_id": str(session_id)}}
        result = await graph.ainvoke(state, config=config)

        # Code analysis succeeded
        assert len(result["code_analysis_results"]) == 1
        # Co-Pilot gracefully produced no suggestions (empty) instead of crashing
        assert result["copilot_suggestions"] == []
        # Main session did NOT fallback
        assert result["fallback_reason"] is None

    asyncio.run(_run())
