# LOCATION: services/job_service/job_service/schemas/public_schemas.py

"""Pydantic schema for the public job board (PROMPT_B2).
Includes `interview_rounds` limited to {round_number, name, type, duration_minutes}."""

from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class PublicInterviewRoundSchema(BaseModel):
    round_number: int
    name: str
    type: str
    duration_minutes: int


class PublicJobResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    job_id: uuid.UUID
    tenant_id: uuid.UUID
    tenant_subdomain: str
    company_name: str
    title: str
    description: str
    skills_tags: list[str]
    experience_level: str | None = None
    location: str | None = None
    salary_min: int | None = None
    salary_max: int | None = None
    application_count: int
    created_at: datetime
    interview_rounds: list[PublicInterviewRoundSchema] = Field(default_factory=list)