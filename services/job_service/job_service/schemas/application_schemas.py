# LOCATION: services/job_service/job_service/schemas/application_schemas.py

"""Pydantic schemas for candidate application submission + recruiter
applicant review and pipeline progress (PROMPT_B2)."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field

RoundProgressState = Literal["COMPLETED", "CURRENT", "UPCOMING", "REJECTED_HERE", "HIRED"]


class RoundProgressItem(BaseModel):
    round_number: int
    name: str
    type: str
    duration_minutes: int
    state: RoundProgressState


class ApplicationProgressResponse(BaseModel):
    total_rounds: int
    current_round: int
    status: Literal["APPLIED", "ADVANCED", "REJECTED", "HIRED"]
    rejected_at_round: int | None = None
    rounds: list[RoundProgressItem] = Field(default_factory=list)


class SubmitApplicationRequest(BaseModel):
    resume_id: uuid.UUID | None = None
    cover_note: str | None = None


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    application_id: uuid.UUID
    job_id: uuid.UUID
    candidate_user_id: uuid.UUID
    resume_id: uuid.UUID | None = None
    cover_note: str | None = None
    status: Literal["APPLIED", "ADVANCED", "REJECTED", "HIRED"]
    current_round: int = 0
    rejected_at_round: int | None = None
    ai_rank: int | None = None
    ai_rank_evidence: dict[str, Any] | None = None
    applied_at: datetime
    reviewed_by: uuid.UUID | None = None
    reviewed_at: datetime | None = None
    progress: ApplicationProgressResponse | None = None


class CandidateApplicationResponse(BaseModel):
    """Candidate-visible application details and round progress.

    Confidentiality rule (Section: candidate progress): NEVER expose recruiter
    notes (reviewed_by, reviewed_at), AI rank, evidence or scores to candidates.
    """

    model_config = ConfigDict(from_attributes=True)

    application_id: uuid.UUID
    job_id: uuid.UUID
    candidate_user_id: uuid.UUID
    resume_id: uuid.UUID | None = None
    cover_note: str | None = None
    status: Literal["APPLIED", "ADVANCED", "REJECTED", "HIRED"]
    current_round: int = 0
    rejected_at_round: int | None = None
    applied_at: datetime
    progress: ApplicationProgressResponse


class AdvanceOrRejectRequest(BaseModel):
    reason: str | None = None


class RankingDecisionRequest(BaseModel):
    approved: bool
    reason: str | None = None


class RankingDecisionResponse(BaseModel):
    job_id: uuid.UUID
    thread_id: str
    approved: bool
    published: bool
    ranked_count: int