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

try:
    from google import genai
    from google.genai import errors, types
    _HAS_GENAI = True
except ImportError:  # pragma: no cover
    genai = None  # type: ignore
    errors = None  # type: ignore
    types = None  # type: ignore
    _HAS_GENAI = False

from agent_service.guardrails import GuardrailService
from agent_service.schemas.ranking_schemas import CandidateProfileInput, JobOpeningInput
from agent_service.services.ranking_agent_service import (
    AGENT_RANKING_COMPLETED_TOPIC,
    RankingAgentService,
    RankingRunNotFoundError,
    RankingRunResult,
)

from .config import get_config
from .models import JobApplication, JobOpening

logger = logging.getLogger("job_service.ranking_bridge")

PublishFn = Callable[[str, Any], Awaitable[None]]


# ─────────────────────────────────────────────────────────────────────
# Narrative LLM Provider (Gemini with deterministic fallback)
# ─────────────────────────────────────────────────────────────────────

def get_gemini_client(api_key: str | None = None) -> genai.Client | None:
    """Returns a google.genai.Client if an API key is configured, else None."""
    if not _HAS_GENAI:
        return None
    config = get_config()
    key = api_key or config.gemini_api_key or os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
    if not key or key.strip().lower() in ("mock", "test", "none", ""):
        return None
    try:
        return genai.Client(api_key=key.strip())
    except Exception as exc:
        logger.warning("Failed to initialize Google Gemini Client: %s", exc)
        return None


def _synthesize_fallback_narrative(prompt: str) -> str:
    """Generates an evidence-based, bias-free narrative citing matched skills.

    Complies with:
    - Rule 2.2: Must reference at least one skill from job requirements if present.
    - Rule 3.1: Strict bias guardrail (no demographic signals, name, age, gender, location).
    """
    req_match = re.search(r"Job requirements:\s*(.*)", prompt)
    job_skills_str = req_match.group(1).strip() if req_match else ""
    job_skills = [s.strip() for s in job_skills_str.split(",") if s.strip()]

    matched_match = re.search(r"Candidate matched skills:\s*(.*)", prompt)
    matched_str = matched_match.group(1).strip() if matched_match else ""
    matched_skills = [s.strip() for s in matched_str.split(",") if s.strip()]

    if matched_skills:
        return (
            f"Strong candidate match demonstrating proficiency in {', '.join(matched_skills)}. "
            f"Demonstrated background aligns with the core requirements of the position."
        )
    elif job_skills:
        return (
            f"Candidate was evaluated against key requirements including {', '.join(job_skills[:2])}, "
            f"though specific proficiency was not highlighted in the application profile."
        )
    return "Candidate profile reflects relevant technical background and foundation."


async def gemini_ranking_narrative_llm_call(prompt: str) -> str:
    """Invokes Gemini to generate candidate narrative, or falls back to clean synthesis."""
    client = get_gemini_client()
    if client is None:
        return _synthesize_fallback_narrative(prompt)

    config = get_config()
    model = config.gemini_model or "gemini-2.5-flash"
    timeout = config.llm_request_timeout_seconds

    system_instruction = (
        "You are an objective hiring evaluation assistant at InSyncHire.\n"
        "Write a concise 1-2 sentence evidence-based narrative explaining the candidate's match "
        "against job requirements, citing specific matched technical skills and gaps.\n"
        "Rules:\n"
        "- Base evaluation strictly on technical evidence.\n"
        "- Never mention candidate name, location, age, gender, nationality, or demographic attributes "
        "(strict bias guardrail compliance).\n"
        "- Return plain text only (no JSON, no markdown headings)."
    )

    gen_config = types.GenerateContentConfig(
        system_instruction=system_instruction,
        response_mime_type="text/plain",
        temperature=0.2,
        automatic_function_calling=types.AutomaticFunctionCallingConfig(disable=True),
    )

    try:
        response = await asyncio.wait_for(
            client.aio.models.generate_content(
                model=model,
                contents=prompt,
                config=gen_config,
            ),
            timeout=timeout,
        )
        text = getattr(response, "text", None)
        if text and text.strip():
            return text.strip()
    except Exception as exc:
        logger.warning("Gemini ranking narrative call failed, falling back to deterministic synthesis: %s", exc)

    return _synthesize_fallback_narrative(prompt)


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
    ):
        self._publish = publish
        self._guardrail_service = guardrail_service or GuardrailService()
        self._narrative_llm_call = narrative_llm_call or gemini_ranking_narrative_llm_call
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
