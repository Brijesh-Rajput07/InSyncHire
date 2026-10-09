# LOCATION: services/job_service/job_service/services/application_service.py

"""
Application submission + review business logic (Section: STAGE 2 —
APPLICATION, STAGE 4 — SHORTLISTING, PROMPT_B2 — Interview Rounds & Progress).

Candidate-facing methods (`submit_application`, `get_my_application`, `get_candidate_application`)
are scoped to the calling candidate's own user_id. Recruiter-facing methods
(`list_applicants`, `advance`, `hire`, `reject`) take org_id from the caller's
verified tenant-scoped token.
"""

from __future__ import annotations

import logging
import uuid
from typing import Any

from insynchire_events import Topics
from insynchire_events.schemas import ApplicationSubmittedEvent, CandidateAdvancedEvent, CandidateRejectedEvent
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from ..models import JobApplication, JobOpening
from ..ranking_bridge import RankingBridge, RankingRunResult
from ..repositories import JobApplicationRepository, JobOpeningRepository, ProcessLogRepository
from ..schemas import ApplicationProgressResponse, RoundProgressItem

logger = logging.getLogger("job_service.application_service")

_DEFAULT_BRIDGE = object()


class ApplicationError(Exception):
    """Base class for application failures."""


class JobNotOpenError(ApplicationError):
    def __init__(self):
        super().__init__("This job is not currently accepting applications")


class AlreadyAppliedError(ApplicationError):
    def __init__(self):
        super().__init__("You have already applied to this job")


class ApplicationNotFoundError(ApplicationError):
    def __init__(self):
        super().__init__("Application not found")


class ApplicationNotInThisOrgError(ApplicationError):
    def __init__(self):
        super().__init__("This application does not belong to your organization")


class TerminalApplicationError(ApplicationError):
    def __init__(self, message: str = "Cannot transition an application in a terminal state (HIRED or REJECTED)"):
        super().__init__(message)


class FinalRoundReachedError(ApplicationError):
    def __init__(self, message: str = "Final round reached; use /hire or /reject"):
        super().__init__(message)


class NotAtFinalRoundError(ApplicationError):
    def __init__(self, message: str = "Cannot hire: candidate is not at the final round"):
        super().__init__(message)


class ApplicationConflictError(ApplicationError):
    def __init__(self, message: str = "Application was modified concurrently or is no longer in the expected round/state"):
        super().__init__(message)


class ApplicationService:
    def __init__(self, *, publish, ranking_bridge: Any = _DEFAULT_BRIDGE):
        self._publish = publish
        if ranking_bridge is _DEFAULT_BRIDGE:
            self._ranking_bridge = RankingBridge(publish=publish)
        else:
            self._ranking_bridge = ranking_bridge

    async def submit_application(
        self,
        *,
        session: AsyncSession,
        tenant_id: uuid.UUID,
        job_id: uuid.UUID,
        candidate_user_id: uuid.UUID,
        resume_id: uuid.UUID | None,
        cover_note: str | None,
        trace_id: str,
    ) -> JobApplication:
        job_repo = JobOpeningRepository(session)
        job = await job_repo.get_by_id(job_id)
        if job is None or job.status != "OPEN":
            raise JobNotOpenError()

        app_repo = JobApplicationRepository(session)
        existing = await app_repo.get_by_job_and_candidate(job_id, candidate_user_id)
        if existing is not None:
            raise AlreadyAppliedError()

        try:
            application = await app_repo.create(
                tenant_id=tenant_id,
                job_id=job_id,
                candidate_user_id=candidate_user_id,
                resume_id=resume_id,
                cover_note=cover_note,
            )
            await job_repo.increment_application_count(job)

            # Audit: record process log for initial submission
            await ProcessLogRepository(session).create(
                tenant_id=tenant_id,
                entity_type="application",
                entity_id=application.application_id,
                stage="APPLIED",
                actor_user_id=candidate_user_id,
                action="SUBMIT",
                before_state=None,
                after_state={
                    "status": "APPLIED",
                    "current_round": 0,
                    "rejected_at_round": None,
                },
                outcome="SUCCESS",
                trace_id=trace_id,
            )
            await session.commit()
        except IntegrityError as exc:
            await session.rollback()
            raise AlreadyAppliedError() from exc

        await session.refresh(application)

        await self._publish(
            Topics.APPLICATION_SUBMITTED.value,
            ApplicationSubmittedEvent(
                trace_id=trace_id,
                tenant_id=tenant_id,
                application_id=application.application_id,
                job_id=job_id,
                candidate_user_id=candidate_user_id,
                resume_id=resume_id or uuid.UUID(int=0),
            ),
        )
        return application

    async def get_my_application(
        self, session: AsyncSession, *, job_id: uuid.UUID, candidate_user_id: uuid.UUID
    ) -> JobApplication | None:
        return await JobApplicationRepository(session).get_by_job_and_candidate(job_id, candidate_user_id)

    def compute_progress(
        self, application: JobApplication, job: JobOpening
    ) -> ApplicationProgressResponse:
        rounds = job.interview_rounds or []
        total_rounds = len(rounds) if rounds else 1

        round_items: list[RoundProgressItem] = []
        for r in rounds:
            rn = r["round_number"]
            if application.status == "HIRED":
                r_state = "HIRED" if rn == application.current_round else "COMPLETED"
            elif application.status == "REJECTED":
                if rn == application.rejected_at_round:
                    r_state = "REJECTED_HERE"
                elif application.rejected_at_round is not None and rn < application.rejected_at_round:
                    r_state = "COMPLETED"
                else:
                    r_state = "UPCOMING"
            else:  # APPLIED or ADVANCED
                if rn < application.current_round:
                    r_state = "COMPLETED"
                elif rn == application.current_round:
                    r_state = "CURRENT"
                else:
                    r_state = "UPCOMING"

            round_items.append(
                RoundProgressItem(
                    round_number=rn,
                    name=r["name"],
                    type=r["type"],
                    duration_minutes=r["duration_minutes"],
                    state=r_state,
                )
            )

        return ApplicationProgressResponse(
            total_rounds=total_rounds,
            current_round=application.current_round,
            status=application.status,
            rejected_at_round=application.rejected_at_round,
            rounds=round_items,
        )

    async def get_candidate_application_with_progress(
        self, session: AsyncSession, *, job_id: uuid.UUID, candidate_user_id: uuid.UUID
    ) -> tuple[JobApplication, ApplicationProgressResponse] | None:
        application = await self.get_my_application(session, job_id=job_id, candidate_user_id=candidate_user_id)
        if application is None:
            return None
        job = await JobOpeningRepository(session).get_by_id(job_id)
        if job is None:
            return None
        progress = self.compute_progress(application, job)
        return application, progress

    async def _get_owned_application_and_job(
        self, session: AsyncSession, *, application_id: uuid.UUID, org_id: uuid.UUID
    ) -> tuple[JobApplication, JobOpening]:
        app_repo = JobApplicationRepository(session)
        application = await app_repo.get_by_id(application_id)
        if application is None:
            raise ApplicationNotFoundError()
        job = await JobOpeningRepository(session).get_by_id(application.job_id)
        if job is None or job.org_id != org_id:
            raise ApplicationNotInThisOrgError()
        return application, job

    async def _get_owned_application(
        self, session: AsyncSession, *, application_id: uuid.UUID, org_id: uuid.UUID
    ) -> JobApplication:
        application, _ = await self._get_owned_application_and_job(session, application_id=application_id, org_id=org_id)
        return application

    async def list_applicants(
        self,
        session: AsyncSession,
        *,
        job_id: uuid.UUID,
        org_id: uuid.UUID,
        tenant_id: uuid.UUID | None = None,
        trace_id: str = "unset",
    ) -> list[JobApplication]:
        job = await JobOpeningRepository(session).get_by_id(job_id)
        if job is None or job.org_id != org_id:
            raise ApplicationNotInThisOrgError()

        app_repo = JobApplicationRepository(session)
        applications = await app_repo.list_for_job(job_id)

        # Trigger AI Ranking Agent (Graph 2) if applications exist and any are unranked
        if applications and self._ranking_bridge is not None and any(a.ai_rank is None for a in applications):
            try:
                run_result = await self._ranking_bridge.start_ranking_for_job(
                    job=job,
                    applications=applications,
                    tenant_id=tenant_id or job.tenant_id,
                    trace_id=trace_id,
                )
                if run_result.ranking_result and not run_result.blocked:
                    for ranked in run_result.ranking_result.ranked_candidates:
                        for app in applications:
                            if str(app.candidate_user_id) == str(ranked.user_id):
                                evidence = {
                                    "match_score": ranked.match_score,
                                    "evidence_narrative": ranked.evidence_narrative,
                                    "matched_skills": ranked.matched_skills,
                                    "gaps": ranked.gaps,
                                    "confidence": ranked.confidence,
                                    "rank": ranked.rank,
                                }
                                await app_repo.update_ai_rank(app, ai_rank=ranked.rank, ai_rank_evidence=evidence)
                                break
                    await session.commit()
                    applications = await app_repo.list_for_job(job_id)
            except Exception as exc:
                logger.warning("AI Ranking Agent execution encountered an error: %s", exc)

        return applications

    async def decide_ranking(
        self,
        session: AsyncSession,
        *,
        job_id: uuid.UUID,
        org_id: uuid.UUID,
        approved: bool,
        tenant_id: uuid.UUID,
        trace_id: str = "unset",
    ) -> RankingRunResult:
        job = await JobOpeningRepository(session).get_by_id(job_id)
        if job is None or job.org_id != org_id:
            raise ApplicationNotInThisOrgError()

        if self._ranking_bridge is None:
            raise ApplicationError("Ranking service is not configured")

        return await self._ranking_bridge.resume_ranking_decision(
            job_id=job_id,
            approved=approved,
            tenant_id=tenant_id,
            trace_id=trace_id,
        )

    async def advance(
        self,
        session: AsyncSession,
        *,
        application_id: uuid.UUID,
        org_id: uuid.UUID,
        advanced_by: uuid.UUID,
        tenant_id: uuid.UUID,
        trace_id: str,
    ) -> JobApplication:
        application, job = await self._get_owned_application_and_job(
            session, application_id=application_id, org_id=org_id
        )

        expected_round = application.current_round
        if application.status in ("HIRED", "REJECTED"):
            raise TerminalApplicationError()

        rounds = job.interview_rounds or []
        total_rounds = len(rounds) if rounds else 1

        if application.current_round >= total_rounds:
            raise FinalRoundReachedError()

        next_round = application.current_round + 1

        before_state = {
            "status": application.status,
            "current_round": application.current_round,
            "rejected_at_round": application.rejected_at_round,
        }
        after_state = {
            "status": "ADVANCED",
            "current_round": next_round,
            "rejected_at_round": application.rejected_at_round,
        }

        success = await JobApplicationRepository(session).advance(
            application, expected_round=expected_round, next_round=next_round, reviewed_by=advanced_by
        )
        if not success:
            fresh = await JobApplicationRepository(session).get_by_id(application_id)
            if fresh is not None and fresh.status in ("HIRED", "REJECTED"):
                raise TerminalApplicationError()
            if fresh is not None and fresh.current_round >= total_rounds:
                raise FinalRoundReachedError()
            raise ApplicationConflictError("Concurrent modification: application round changed")

        # Audit: record process log
        await ProcessLogRepository(session).create(
            tenant_id=tenant_id,
            entity_type="application",
            entity_id=application_id,
            stage=f"ROUND_{next_round}",
            actor_user_id=advanced_by,
            action="ADVANCE",
            before_state=before_state,
            after_state=after_state,
            outcome="SUCCESS",
            trace_id=trace_id,
        )

        await session.commit()
        await session.refresh(application)

        await self._publish(
            Topics.CANDIDATE_ADVANCED.value,
            CandidateAdvancedEvent(
                trace_id=trace_id,
                tenant_id=tenant_id,
                application_id=application_id,
                job_id=application.job_id,
                candidate_user_id=application.candidate_user_id,
                new_stage=f"ROUND_{next_round}",
                advanced_by=advanced_by,
            ),
        )
        return application

    async def hire(
        self,
        session: AsyncSession,
        *,
        application_id: uuid.UUID,
        org_id: uuid.UUID,
        hired_by: uuid.UUID,
        tenant_id: uuid.UUID,
        trace_id: str,
    ) -> JobApplication:
        application, job = await self._get_owned_application_and_job(
            session, application_id=application_id, org_id=org_id
        )

        expected_round = application.current_round
        if application.status in ("HIRED", "REJECTED"):
            raise TerminalApplicationError()

        rounds = job.interview_rounds or []
        total_rounds = len(rounds) if rounds else 1

        if application.current_round != total_rounds:
            raise NotAtFinalRoundError(
                f"Cannot hire: application is at round {application.current_round}, but job requires {total_rounds} rounds"
            )

        before_state = {
            "status": application.status,
            "current_round": application.current_round,
            "rejected_at_round": application.rejected_at_round,
        }
        after_state = {
            "status": "HIRED",
            "current_round": application.current_round,
            "rejected_at_round": application.rejected_at_round,
        }

        success = await JobApplicationRepository(session).hire(
            application, expected_round=expected_round, reviewed_by=hired_by
        )
        if not success:
            fresh = await JobApplicationRepository(session).get_by_id(application_id)
            if fresh is not None and fresh.status in ("HIRED", "REJECTED"):
                raise TerminalApplicationError()
            raise ApplicationConflictError("Concurrent modification: application status or round changed")

        # Audit: record process log
        await ProcessLogRepository(session).create(
            tenant_id=tenant_id,
            entity_type="application",
            entity_id=application_id,
            stage="HIRED",
            actor_user_id=hired_by,
            action="HIRE",
            before_state=before_state,
            after_state=after_state,
            outcome="SUCCESS",
            trace_id=trace_id,
        )

        await session.commit()
        await session.refresh(application)

        await self._publish(
            Topics.CANDIDATE_ADVANCED.value,
            CandidateAdvancedEvent(
                trace_id=trace_id,
                tenant_id=tenant_id,
                application_id=application_id,
                job_id=application.job_id,
                candidate_user_id=application.candidate_user_id,
                new_stage="HIRED",
                advanced_by=hired_by,
            ),
        )
        return application

    async def reject(
        self,
        session: AsyncSession,
        *,
        application_id: uuid.UUID,
        org_id: uuid.UUID,
        rejected_by: uuid.UUID,
        tenant_id: uuid.UUID,
        reason: str | None,
        trace_id: str,
    ) -> JobApplication:
        application, _ = await self._get_owned_application_and_job(
            session, application_id=application_id, org_id=org_id
        )

        expected_round = application.current_round
        if application.status in ("HIRED", "REJECTED"):
            raise TerminalApplicationError()

        before_state = {
            "status": application.status,
            "current_round": application.current_round,
            "rejected_at_round": application.rejected_at_round,
        }
        after_state = {
            "status": "REJECTED",
            "current_round": application.current_round,
            "rejected_at_round": application.current_round,
        }

        success = await JobApplicationRepository(session).reject(
            application, expected_round=expected_round, reviewed_by=rejected_by
        )
        if not success:
            fresh = await JobApplicationRepository(session).get_by_id(application_id)
            if fresh is not None and fresh.status in ("HIRED", "REJECTED"):
                raise TerminalApplicationError()
            raise ApplicationConflictError("Concurrent modification: application status or round changed")

        # Audit: record process log
        await ProcessLogRepository(session).create(
            tenant_id=tenant_id,
            entity_type="application",
            entity_id=application_id,
            stage=f"ROUND_{application.current_round}",
            actor_user_id=rejected_by,
            action="REJECT",
            before_state=before_state,
            after_state=after_state,
            outcome="SUCCESS",
            trace_id=trace_id,
        )

        await session.commit()
        await session.refresh(application)

        await self._publish(
            Topics.CANDIDATE_REJECTED.value,
            CandidateRejectedEvent(
                trace_id=trace_id,
                tenant_id=tenant_id,
                application_id=application_id,
                job_id=application.job_id,
                candidate_user_id=application.candidate_user_id,
                rejected_by=rejected_by,
                reason=reason,
            ),
        )
        return application