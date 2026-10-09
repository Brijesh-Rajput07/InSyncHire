# LOCATION: services/job_service/job_service/ranking_bridge.py

"""
Phase 17 / Stage 3 wiring: Bridge between Job Service (M5) and Agent Service's
Graph 2 (AI Ranking Agent, M6).

*** ARCHITECTURAL DECISION: in-process import, not HTTP ***
Section 13.2 established that cross-service interactions in InSyncHire follow
either a shared library import, an async Kafka event, or an in-process package
import. Agent Service has no HTTP surface (Section 6 lists no routes for it).
Per the exact same precedent set by Interview Service's `agent_bridge.py`, Job
Service imports the `agent_service` package directly (as a Python dependency in
`pyproject.toml`) and invokes `RankingAgentService` in-process.

This module is the single bridge surface for that dependency. If/when Agent Service
scales out as a standalone microservice with its own HTTP surface, this module is
the only file in Job Service that needs to change -- swapping the in-process call
for an HTTP client.

*** REAL LLM / GEMINI WIRED IN ***
Following Section 10i and Phase 15 conventions, API keys are resolved strictly
from environment variables (`GEMINI_API_KEY` or `GOOGLE_API_KEY`). When keys are
absent (e.g. in offline test/CI runs), an evidence-based deterministic synthesizer
generates candidate narratives citing matched skills, strictly complying with
Layer 2 (Rule 2.2 skills citation) and Layer 3 (Rule 3.1 no demographic bias).
"""

from __future__ import annotations

import asyncio
import logging
import os
import re
import uuid
from typing import Any, Awaitable, Callable

from agent_service.guardrails import GuardrailService
from agent_service.schemas.ranking_schemas import CandidateProfileInput, JobOpeningInput
from agent_service.services.ranking_agent_service import (
    AGENT_RANKING_COMPLETED_TOPIC,
    RankingAgentService,
    RankingRunNotFoundError,
    RankingRunResult,
)
from insynchire_llm import LLMGateway, make_text_llm_call

from .config import get_config
from .models import JobApplication, JobOpening

logger = logging.getLogger("job_service.ranking_bridge")

PublishFn = Callable[[str, Any], Awaitable[None]]


# ─────────────────────────────────────────────────────────────────────
# Narrative LLM Provider via Central Groq Gateway (Task B3)
# ─────────────────────────────────────────────────────────────────────

RANKING_NARRATIVE_SYSTEM_INSTRUCTION = (
    "You are an objective hiring evaluation assistant at InSyncHire.\n"
    "Write a concise 1-2 sentence evidence-based narrative explaining the candidate's match "
    "against job requirements, citing specific matched technical skills and gaps.\n"
    "Rules:\n"
    "- Base evaluation strictly on technical evidence.\n"
    "- Never mention candidate name, location, age, gender, nationality, or demographic attributes "
    "(strict bias guardrail compliance).\n"
    "- Return plain text only (no JSON, no markdown headings)."
)


async def ranking_narrative_llm_call(prompt: str) -> str:
    """Invokes central Groq gateway (profile: narrative) to generate candidate narrative."""
    from .dependencies import get_llm_gateway

    gw = get_llm_gateway()
    call = make_text_llm_call(gw, "narrative", RANKING_NARRATIVE_SYSTEM_INSTRUCTION)
    return await call(prompt)


# ─────────────────────────────────────────────────────────────────────
# Ranking Bridge
# ─────────────────────────────────────────────────────────────────────

class RankingBridge:
    """Bridge encapsulating RankingAgentService for Job Service."""

    def __init__(
        self,
        *,
        publish: PublishFn | None = None,
        guardrail_service: GuardrailService | None = None,
        narrative_llm_call: Callable[[str], Awaitable[str]] | None = None,
        gateway: LLMGateway | None = None,
    ):
        self._publish = publish
        self._guardrail_service = guardrail_service or GuardrailService()
        if narrative_llm_call is not None:
            self._narrative_llm_call = narrative_llm_call
        elif gateway is not None:
            self._narrative_llm_call = make_text_llm_call(gateway, "narrative", RANKING_NARRATIVE_SYSTEM_INSTRUCTION)
        else:
            self._narrative_llm_call = ranking_narrative_llm_call

        self._ranking_service = RankingAgentService(
            guardrail_service=self._guardrail_service,
            narrative_llm_call=self._narrative_llm_call,
            publish=self._publish,
        )

    @staticmethod
    def thread_id_for_job(job_id: uuid.UUID) -> str:
        """Deterministic thread_id matching the job_id so start and resume locate the same run."""
        return f"ranking:{job_id}"

    async def start_ranking_for_job(
        self,
        *,
        job: JobOpening,
        applications: list[JobApplication],
        tenant_id: uuid.UUID | None = None,
        trace_id: str = "unset",
    ) -> RankingRunResult:
        """Constructs inputs and executes Graph 2 up to the human_approval_node interrupt."""
        job_input = JobOpeningInput(
            job_id=job.job_id,
            title=job.title,
            description=job.description,
            skills_tags=job.skills_tags or [],
            experience_level=job.experience_level,
        )

        candidate_profiles: list[CandidateProfileInput] = []
        for app in applications:
            cover_text = app.cover_note or ""
            # Extract skills matching job.skills_tags from cover note
            matched_skills = [
                s for s in (job.skills_tags or [])
                if s.lower() in cover_text.lower()
            ]
            # Parse experience years if stated
            exp_match = re.search(r"(\d+)\+?\s*years?", cover_text, re.IGNORECASE)
            experience_years = int(exp_match.group(1)) if exp_match else None

            candidate_profiles.append(
                CandidateProfileInput(
                    user_id=app.candidate_user_id,
                    skills=matched_skills,
                    experience_years=experience_years,
                    bio=cover_text,
                    resume_text=cover_text,
                )
            )

        thread_id = self.thread_id_for_job(job.job_id)
        return await self._ranking_service.start_ranking(
            job_opening=job_input,
            candidate_profiles=candidate_profiles,
            tenant_id=tenant_id or job.tenant_id,
            trace_id=trace_id,
            thread_id=thread_id,
        )

    async def resume_ranking_decision(
        self,
        *,
        job_id: uuid.UUID,
        approved: bool,
        tenant_id: uuid.UUID | None = None,
        trace_id: str = "unset",
    ) -> RankingRunResult:
        """Resumes Graph 2 from human_approval_node with recruiter's approve/reject decision.

        On approval, publishes `agent.ranking_completed` via Kafka.
        """
        thread_id = self.thread_id_for_job(job_id)
        return await self._ranking_service.resume_after_human_decision(
            thread_id=thread_id,
            approved=approved,
            tenant_id=tenant_id,
            trace_id=trace_id,
        )
