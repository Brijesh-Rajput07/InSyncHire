# LOCATION: services/job_service/job_service/repositories/job_application_repository.py

"""Repository for `job_applications` (tenant DB)."""

from __future__ import annotations

import uuid
from datetime import datetime, timezone

from sqlalchemy import case, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from ..models import JobApplication


class JobApplicationRepository:
    def __init__(self, session: AsyncSession):
        self._session = session

    async def get_by_id(self, application_id: uuid.UUID) -> JobApplication | None:
        result = await self._session.execute(
            select(JobApplication).where(JobApplication.application_id == application_id)
        )
        return result.scalar_one_or_none()

    async def get_by_job_and_candidate(
        self, job_id: uuid.UUID, candidate_user_id: uuid.UUID
    ) -> JobApplication | None:
        result = await self._session.execute(
            select(JobApplication).where(
                JobApplication.job_id == job_id, JobApplication.candidate_user_id == candidate_user_id
            )
        )
        return result.scalar_one_or_none()

    async def list_for_job(self, job_id: uuid.UUID) -> list[JobApplication]:
        result = await self._session.execute(
            select(JobApplication)
            .where(JobApplication.job_id == job_id)
            .order_by(
                case((JobApplication.ai_rank.is_(None), 1), else_=0),
                JobApplication.ai_rank.asc(),
                JobApplication.applied_at.desc(),
            )
        )
        return list(result.scalars().all())

    async def create(
        self,
        *,
        tenant_id: uuid.UUID,
        job_id: uuid.UUID,
        candidate_user_id: uuid.UUID,
        resume_id: uuid.UUID | None,
        cover_note: str | None,
    ) -> JobApplication:
        application = JobApplication(
            application_id=uuid.uuid4(),
            tenant_id=tenant_id,
            job_id=job_id,
            candidate_user_id=candidate_user_id,
            resume_id=resume_id,
            cover_note=cover_note,
            status="APPLIED",
            current_round=0,
            rejected_at_round=None,
        )
        self._session.add(application)
        await self._session.flush()
        return application

    async def advance(
        self,
        application: JobApplication,
        *,
        expected_round: int,
        next_round: int,
        reviewed_by: uuid.UUID,
    ) -> bool:
        now = datetime.now(timezone.utc)
        stmt = (
            update(JobApplication)
            .where(
                JobApplication.application_id == application.application_id,
                JobApplication.current_round == expected_round,
                JobApplication.status.not_in(["HIRED", "REJECTED"]),
            )
            .values(
                current_round=next_round,
                status="ADVANCED",
                reviewed_by=reviewed_by,
                reviewed_at=now,
            )
        )
        res = await self._session.execute(stmt)
        if res.rowcount == 0:
            return False
        await self._session.refresh(application)
        return True

    async def hire(
        self,
        application: JobApplication,
        *,
        expected_round: int,
        reviewed_by: uuid.UUID,
    ) -> bool:
        now = datetime.now(timezone.utc)
        stmt = (
            update(JobApplication)
            .where(
                JobApplication.application_id == application.application_id,
                JobApplication.current_round == expected_round,
                JobApplication.status.not_in(["HIRED", "REJECTED"]),
            )
            .values(
                status="HIRED",
                reviewed_by=reviewed_by,
                reviewed_at=now,
            )
        )
        res = await self._session.execute(stmt)
        if res.rowcount == 0:
            return False
        await self._session.refresh(application)
        return True

    async def reject(
        self,
        application: JobApplication,
        *,
        expected_round: int,
        reviewed_by: uuid.UUID,
    ) -> bool:
        now = datetime.now(timezone.utc)
        stmt = (
            update(JobApplication)
            .where(
                JobApplication.application_id == application.application_id,
                JobApplication.current_round == expected_round,
                JobApplication.status.not_in(["HIRED", "REJECTED"]),
            )
            .values(
                status="REJECTED",
                rejected_at_round=expected_round,
                reviewed_by=reviewed_by,
                reviewed_at=now,
            )
        )
        res = await self._session.execute(stmt)
        if res.rowcount == 0:
            return False
        await self._session.refresh(application)
        return True

    async def set_status(
        self, application: JobApplication, *, status: str, reviewed_by: uuid.UUID
    ) -> JobApplication:
        application.status = status
        application.reviewed_by = reviewed_by
        application.reviewed_at = datetime.now(timezone.utc)
        await self._session.flush()
        return application

    async def update_ai_rank(
        self, application: JobApplication, *, ai_rank: int, ai_rank_evidence: dict
    ) -> JobApplication:
        application.ai_rank = ai_rank
        application.ai_rank_evidence = ai_rank_evidence
        await self._session.flush()
        return application