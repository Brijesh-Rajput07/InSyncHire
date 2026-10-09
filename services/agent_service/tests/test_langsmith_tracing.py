# LOCATION: services/agent_service/tests/test_langsmith_tracing.py
"""
Tests for LangSmith tracing integration in Graph 1 (InterviewAgentService)
and Graph 2 (RankingAgentService).

Verifies:
- build_runnable_config produces valid LangGraph RunnableConfig structures
- Tags, run_name, and metadata are correctly set for both graphs
- Tenant scoping and thread_id are embedded in trace metadata
- Execution of Graph 1 and Graph 2 with tracing active succeeds end-to-end
"""

import asyncio
import os
import uuid
import pytest
from unittest.mock import patch

from agent_service.tracing import (
    build_runnable_config,
    get_default_project_name,
    get_langsmith_tracer,
    is_tracing_enabled,
)
from agent_service.services import InterviewAgentService, RankingAgentService
from agent_service.schemas.ranking_schemas import CandidateProfileInput, JobOpeningInput
from .conftest import build_guardrail_service


def test_build_runnable_config_defaults():
    config = build_runnable_config(
        thread_id="test-thread-123",
        run_name="test_run",
        tags=["unit_test"],
        metadata={"custom_key": "custom_value"},
    )
    assert config["configurable"]["thread_id"] == "test-thread-123"
    assert config["run_name"] == "test_run"
    assert "unit_test" in config["tags"]
    assert config["metadata"]["custom_key"] == "custom_value"
    assert config["metadata"]["thread_id"] == "test-thread-123"


def test_build_runnable_config_with_tenant():
    tenant_id = uuid.uuid4()
    config = build_runnable_config(
        thread_id="test-thread-456",
        run_name="tenant_run",
        tenant_id=tenant_id,
    )
    assert config["metadata"]["tenant_id"] == str(tenant_id)
    assert f"tenant:{tenant_id}" in config["tags"]


def test_tracing_enabled_detection():
    with patch.dict(os.environ, {"LANGCHAIN_TRACING_V2": "true", "LANGCHAIN_PROJECT": "test_project"}):
        assert is_tracing_enabled() is True
        assert get_default_project_name() == "test_project"
        tracer = get_langsmith_tracer()
        assert tracer is not None
        assert tracer.project_name == "test_project"

        config = build_runnable_config(thread_id="t1", run_name="traced_run")
        assert "callbacks" in config
        assert len(config["callbacks"]) == 1

    with patch.dict(os.environ, {"LANGCHAIN_TRACING_V2": "false"}, clear=True):
        assert is_tracing_enabled() is False
        assert get_langsmith_tracer() is None
        config = build_runnable_config(thread_id="t1", run_name="untraced_run")
        assert "callbacks" not in config


def test_interview_agent_service_tracing_config():
    guardrail_service = build_guardrail_service()

    async def mock_code_llm(p):
        return {"correctness_pct": 100.0}

    async def mock_copilot_llm(p):
        return "hint"

    async def mock_report_llm(p):
        return {"summary": "done"}

    service = InterviewAgentService(
        guardrail_service=guardrail_service,
        code_analysis_llm_call=mock_code_llm,
        copilot_llm_call=mock_copilot_llm,
        report_synthesis_llm_call=mock_report_llm,
    )

    session_id = uuid.uuid4()
    tenant_id = uuid.uuid4()
    config = service._config_for(
        session_id,
        tenant_id=tenant_id,
        run_name="interview_graph:custom_trigger",
        tags=["custom_tag"],
        metadata={"extra_info": "123"},
    )

    assert config["configurable"]["thread_id"] == str(session_id)
    assert config["run_name"] == "interview_graph:custom_trigger"
    assert "interview_pipeline" in config["tags"]
    assert "graph_1" in config["tags"]
    assert "custom_tag" in config["tags"]
    assert f"tenant:{tenant_id}" in config["tags"]
    assert config["metadata"]["tenant_id"] == str(tenant_id)
    assert config["metadata"]["extra_info"] == "123"


def test_interview_agent_service_execution_with_tracing_active():
    """Verify Graph 1 execution with tracing active end-to-end."""
    async def _run():
        guardrail_service = build_guardrail_service()

        async def mock_code_llm(p):
            return {"correctness_pct": 100.0}

        async def mock_copilot_llm(p):
            return "hint"

        async def mock_report_llm(p):
            return {"summary": "done"}

        service = InterviewAgentService(
            guardrail_service=guardrail_service,
            code_analysis_llm_call=mock_code_llm,
            copilot_llm_call=mock_copilot_llm,
            report_synthesis_llm_call=mock_report_llm,
        )

        session_id = uuid.uuid4()
        tenant_id = uuid.uuid4()

        with patch.dict(os.environ, {"LANGCHAIN_TRACING_V2": "true", "LANGCHAIN_PROJECT": "insynchire_eval"}):
            res = await service.handle_trigger(
                session_id=session_id,
                tenant_id=tenant_id,
                candidate_user_id=uuid.uuid4(),
                interviewer_ids=[uuid.uuid4()],
                phase="CODING_ROUND",
                trigger="CODE_DIFF_MEANINGFUL",
                last_meaningful_diff="def add(a, b): return a + b",
                current_language="python",
                current_question={"test_cases": [{"a": 1}]},
            )
            assert res.session_id == str(session_id)
            assert len(res.state["code_analysis_results"]) == 1

    asyncio.run(_run())


def test_ranking_agent_service_tracing_config():
    guardrail_service = build_guardrail_service()

    async def mock_narrative(p):
        return "Strong applicant."

    service = RankingAgentService(
        guardrail_service=guardrail_service,
        narrative_llm_call=mock_narrative,
    )

    thread_id = "ranking:job1:run1"
    tenant_id = uuid.uuid4()
    config = service._config_for(
        thread_id,
        tenant_id=tenant_id,
        run_name="ranking_graph:test",
        tags=["recruiter_action"],
        metadata={"job_id": "job1"},
    )

    assert config["configurable"]["thread_id"] == thread_id
    assert config["run_name"] == "ranking_graph:test"
    assert "ranking_pipeline" in config["tags"]
    assert "graph_2" in config["tags"]
    assert "recruiter_action" in config["tags"]
    assert f"tenant:{tenant_id}" in config["tags"]
    assert config["metadata"]["job_id"] == "job1"


def test_ranking_agent_service_execution_with_tracing_active():
    """Verify Graph 2 execution with tracing active end-to-end."""
    async def _run():
        guardrail_service = build_guardrail_service()

        async def mock_narrative(p):
            return "Solid candidate with strong Python background."

        service = RankingAgentService(
            guardrail_service=guardrail_service,
            narrative_llm_call=mock_narrative,
        )

        job_opening = JobOpeningInput(
            job_id=str(uuid.uuid4()),
            title="Backend Engineer",
            description="Senior backend engineer building high-throughput systems.",
            requirements="Python, FastAPI",
            skills_tags=["python", "fastapi"],
        )
        candidate = CandidateProfileInput(
            user_id=uuid.uuid4(),
            skills=["python", "fastapi"],
            experience_years=5,
            bio="Experienced backend developer specializing in Python microservices.",
        )

        tenant_id = uuid.uuid4()

        with patch.dict(os.environ, {"LANGCHAIN_TRACING_V2": "true", "LANGCHAIN_PROJECT": "insynchire_eval"}):
            result = await service.start_ranking(
                job_opening=job_opening,
                candidate_profiles=[candidate],
                tenant_id=tenant_id,
            )
            assert result.blocked is False
            assert result.awaiting_human_approval is True
            assert result.ranking_result is not None
            assert len(result.ranking_result.ranked_candidates) == 1

    asyncio.run(_run())
