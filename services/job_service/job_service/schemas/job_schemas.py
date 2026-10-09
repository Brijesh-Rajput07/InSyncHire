# LOCATION: services/job_service/job_service/schemas/job_schemas.py

"""Pydantic request/response schemas for recruiter/company_admin job
posting CRUD (Section 6: pure shape validation, no business logic)."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

RoundType = Literal[
    "SCREENING",
    "LIVE_CODING",
    "SYSTEM_DESIGN",
    "TECHNICAL_DEEP_DIVE",
    "BEHAVIORAL",
    "HIRING_MANAGER",
    "TAKE_HOME",
    "CUSTOM",
]


class InterviewRoundSchema(BaseModel):
    round_number: int = Field(..., ge=1, le=10)
    name: str = Field(..., min_length=1, max_length=60)
    type: RoundType
    duration_minutes: int = Field(..., ge=15, le=240)
    description: str | None = Field(default=None, max_length=300)


def validate_interview_rounds(rounds: list[InterviewRoundSchema]) -> list[InterviewRoundSchema]:
    if not (1 <= len(rounds) <= 10):
        raise ValueError("Job must define between 1 and 10 interview rounds")

    expected_numbers = list(range(1, len(rounds) + 1))
    actual_numbers = [r.round_number for r in rounds]
    if actual_numbers != expected_numbers:
        raise ValueError(
            f"round_number must be unique and contiguous from 1 to {len(rounds)}, got {actual_numbers}"
        )

    names = [r.name.strip().lower() for r in rounds]
    if len(set(names)) != len(names):
        raise ValueError("Interview round names must be unique within the job")

    return rounds


def get_default_interview_rounds() -> list[InterviewRoundSchema]:
    return [
        InterviewRoundSchema(
            round_number=1,
            name="Interview",
            type="CUSTOM",
            duration_minutes=60,
        )
    ]


class CreateJobRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: str = Field(..., min_length=1)
    requirements: str | None = None
    skills_tags: list[str] = Field(default_factory=list)
    experience_level: str | None = Field(default=None, max_length=50)
    location: str | None = Field(default=None, max_length=255)
    salary_min: int | None = Field(default=None, ge=0)
    salary_max: int | None = Field(default=None, ge=0)
    interview_rounds: list[InterviewRoundSchema] | None = None

    @field_validator("interview_rounds")
    @classmethod
    def validate_rounds(cls, v: list[InterviewRoundSchema] | None) -> list[InterviewRoundSchema] | None:
        if v is not None:
            return validate_interview_rounds(v)
        return v


class UpdateJobRequest(BaseModel):
    """Partial update -- only fields explicitly present are applied
    (same `exclude_unset=True` convention as user_profile_service)."""

    title: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = None
    requirements: str | None = None
    skills_tags: list[str] | None = None
    experience_level: str | None = Field(default=None, max_length=50)
    location: str | None = Field(default=None, max_length=255)
    salary_min: int | None = Field(default=None, ge=0)
    salary_max: int | None = Field(default=None, ge=0)
    interview_rounds: list[InterviewRoundSchema] | None = None

    @field_validator("interview_rounds")
    @classmethod
    def validate_rounds(cls, v: list[InterviewRoundSchema] | None) -> list[InterviewRoundSchema] | None:
        if v is not None:
            return validate_interview_rounds(v)
        return v


class JobResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    job_id: uuid.UUID
    org_id: uuid.UUID
    title: str
    description: str
    requirements: str | None = None
    skills_tags: list[str]
    experience_level: str | None = None
    location: str | None = None
    salary_min: int | None = None
    salary_max: int | None = None
    status: Literal["OPEN", "CLOSED"]
    posted_by: uuid.UUID
    created_at: datetime
    closed_at: datetime | None = None
    application_count: int
    interview_rounds: list[InterviewRoundSchema] = Field(default_factory=list)