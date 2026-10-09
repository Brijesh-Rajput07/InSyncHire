# LOCATION: services/reporting_service/reporting_service/consumer.py

"""
Headless Kafka consumer for Reporting Service (Section 1: SERVICES list, item 9).
Consumes EVERY topic in `insynchire_events.Topics` and updates `reporting_db`.
"""

from __future__ import annotations

import asyncio
import logging
import uuid
from datetime import datetime, timezone
from typing import Any

from insynchire_events import Topics, subscribe
from insynchire_events.schemas import BaseEvent
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from .models import (
    AgentStats,
    AuditTrail,
    ErrorLog,
    GuardrailLog,
    InterviewStats,
    JobStats,
    KafkaConsumerLag,
    TenantStats,
    UserStats,
)

logger = logging.getLogger("reporting_service.consumer")


class ReportingConsumer:
    """Consumer processing events from all Kafka topics and maintaining reporting aggregates."""

    def __init__(self, session_factory: async_sessionmaker[AsyncSession]):
        self._session_factory = session_factory

    async def handle_event(self, topic: str, event: BaseEvent) -> None:
        """Processes a single event across audit_trail, lag tracking, and domain aggregates."""
        async with self._session_factory() as session:
            try:
                await self._record_audit_trail(session, topic, event)
                await self._record_consumer_lag(session, topic, event)
                await self._route_domain_event(session, topic, event)
                await session.commit()
            except Exception as exc:
                await session.rollback()
                logger.exception("Failed to process event on topic %s: %s", topic, exc)
                raise

    async def _record_audit_trail(self, session: AsyncSession, topic: str, event: BaseEvent) -> None:
        event_id = getattr(event, "event_id", None)
        if event_id is not None:
            res = await session.execute(select(AuditTrail).where(AuditTrail.event_id == event_id))
            if res.scalar_one_or_none() is not None:
                return
        payload = event.model_dump(mode="json") if hasattr(event, "model_dump") else {}
        audit = AuditTrail(
            event_id=event_id or uuid.uuid4(),
            event_type=topic,
            source_service=payload.get("source_service") or payload.get("service_name"),
            actor_user_id=payload.get("user_id") or payload.get("posted_by") or payload.get("candidate_user_id"),
            tenant_id=getattr(event, "tenant_id", None),
            entity_type=topic.split(".")[0],
            entity_id=str(payload.get("job_id") or payload.get("session_id") or payload.get("application_id") or payload.get("user_id") or ""),
            payload=payload,
            trace_id=getattr(event, "trace_id", "unset"),
            timestamp=getattr(event, "timestamp", datetime.now(timezone.utc)),
        )
        session.add(audit)

    async def _record_consumer_lag(self, session: AsyncSession, topic: str, event: BaseEvent) -> None:
        res = await session.execute(select(KafkaConsumerLag).where(KafkaConsumerLag.topic == topic))
        lag = res.scalar_one_or_none()
        now = datetime.now(timezone.utc)
        if lag is None:
            lag = KafkaConsumerLag(
                topic=topic,
                processed_count=1,
                last_event_timestamp=getattr(event, "timestamp", now),
                updated_at=now,
            )
            session.add(lag)
        else:
            lag.processed_count += 1
            lag.last_event_timestamp = getattr(event, "timestamp", now)
            lag.updated_at = now

    async def _route_domain_event(self, session: AsyncSession, topic: str, event: BaseEvent) -> None:
        if topic == Topics.TENANT_SIGNUP_INITIATED.value:
            await self._handle_tenant_signup_initiated(session, event)
        elif topic == Topics.TENANT_CREATED.value:
            await self._handle_tenant_created(session, event)
        elif topic == Topics.TENANT_SUSPENDED.value:
            await self._handle_tenant_suspended(session, event)
        elif topic == Topics.USER_REGISTERED.value:
            await self._handle_user_registered(session, event)
        elif topic == Topics.USER_INVITED.value:
            await self._handle_user_invited(session, event)
        elif topic == Topics.JOB_POSTED.value:
            await self._handle_job_posted(session, event)
        elif topic == Topics.APPLICATION_SUBMITTED.value:
            await self._handle_application_submitted(session, event)
        elif topic == Topics.INTERVIEW_SCHEDULED.value:
            await self._handle_interview_scheduled(session, event)
        elif topic == Topics.INTERVIEW_STARTED.value:
            await self._handle_interview_started(session, event)
        elif topic == Topics.INTERVIEW_COMPLETED.value:
            await self._handle_interview_completed(session, event)
        elif topic == Topics.SCORECARD_GENERATED.value:
            await self._handle_scorecard_generated(session, event)
        elif topic == Topics.AGENT_RANKING_COMPLETED.value:
            await self._handle_agent_invocation(session, "ranking", event)
        elif topic == Topics.AGENT_QUESTION_SUGGESTED.value:
            await self._handle_agent_invocation(session, "question_strategist", event)
        elif topic == Topics.AGENT_CODE_ANALYZED.value:
            await self._handle_agent_invocation(session, "code_analysis", event)
        elif topic == Topics.AGENT_SCORECARD_READY.value:
            await self._handle_agent_invocation(session, "report_synthesis", event)
        elif topic == Topics.AGENT_INTEGRITY_FLAGGED.value:
            await self._handle_agent_integrity_flagged(session, event)
        elif topic == Topics.AGENT_GUARDRAIL_TRIGGERED.value:
            await self._handle_agent_guardrail_triggered(session, event)
        elif topic in (Topics.ERROR_CRITICAL.value, Topics.ERROR_WARNING.value, Topics.MIGRATION_FAILED.value):
            await self._handle_error_event(session, topic, event)

    async def _handle_tenant_signup_initiated(self, session: AsyncSession, event: Any) -> None:
        tenant_id = event.tenant_id
        res = await session.execute(select(TenantStats).where(TenantStats.tenant_id == tenant_id))
        stats = res.scalar_one_or_none()
        if stats is None:
            stats = TenantStats(
                tenant_id=tenant_id,
                subdomain=getattr(event, "subdomain", ""),
                company_name=getattr(event, "company_name", ""),
                status="INITIATED",
                created_at=getattr(event, "timestamp", datetime.now(timezone.utc)),
            )
            session.add(stats)

    async def _handle_tenant_created(self, session: AsyncSession, event: Any) -> None:
        tenant_id = event.tenant_id
        res = await session.execute(select(TenantStats).where(TenantStats.tenant_id == tenant_id))
        stats = res.scalar_one_or_none()
        if stats is None:
            company_name = getattr(event, "company_name", "") or getattr(event, "company_domain", "")
            stats = TenantStats(
                tenant_id=tenant_id,
                subdomain=getattr(event, "subdomain", ""),
                company_name=company_name,
                status="ACTIVE",
                created_at=getattr(event, "timestamp", datetime.now(timezone.utc)),
            )
            session.add(stats)
        else:
            stats.status = "ACTIVE"
            if hasattr(event, "company_name") and event.company_name:
                stats.company_name = event.company_name
            elif not stats.company_name and hasattr(event, "company_domain") and event.company_domain:
                stats.company_name = event.company_domain
            if hasattr(event, "subdomain") and event.subdomain:
                stats.subdomain = event.subdomain

    async def _handle_tenant_suspended(self, session: AsyncSession, event: Any) -> None:
        res = await session.execute(select(TenantStats).where(TenantStats.tenant_id == event.tenant_id))
        stats = res.scalar_one_or_none()
        if stats is not None:
            stats.status = "SUSPENDED"

    async def _handle_user_registered(self, session: AsyncSession, event: Any) -> None:
        user_id = event.user_id
        res = await session.execute(select(UserStats).where(UserStats.user_id == user_id))
        stats = res.scalar_one_or_none()
        if stats is None:
            stats = UserStats(
                user_id=user_id,
                tenant_id=getattr(event, "tenant_id", None),
                account_type=getattr(event, "account_type", "candidate"),
                role=getattr(event, "role", None),
                created_at=getattr(event, "timestamp", datetime.now(timezone.utc)),
            )
            session.add(stats)

    async def _handle_user_invited(self, session: AsyncSession, event: Any) -> None:
        if hasattr(event, "tenant_id") and event.tenant_id:
            res = await session.execute(select(TenantStats).where(TenantStats.tenant_id == event.tenant_id))
            t_stats = res.scalar_one_or_none()
            if t_stats is not None:
                t_stats.user_count += 1

    async def _handle_job_posted(self, session: AsyncSession, event: Any) -> None:
        job_id = event.job_id
        tenant_id = event.tenant_id

        t_res = await session.execute(select(TenantStats).where(TenantStats.tenant_id == tenant_id))
        t_stats = t_res.scalar_one_or_none()
        company_name = t_stats.company_name if t_stats else getattr(event, "company_name", "")
        subdomain = t_stats.subdomain if t_stats else getattr(event, "tenant_subdomain", "")

        j_res = await session.execute(select(JobStats).where(JobStats.job_id == job_id))
        job = j_res.scalar_one_or_none()
        if job is None:
            job = JobStats(
                job_id=job_id,
                tenant_id=tenant_id,
                org_id=getattr(event, "org_id", None),
                company_name=company_name,
                tenant_subdomain=subdomain,
                title=getattr(event, "title", "Job Posting"),
                description=getattr(event, "description", ""),
                requirements=getattr(event, "requirements", None),
                skills_tags=getattr(event, "skills_tags", []),
                experience_level=getattr(event, "experience_level", None),
                location=getattr(event, "location", None),
                salary_min=getattr(event, "salary_min", None),
                salary_max=getattr(event, "salary_max", None),
                status="OPEN",
                created_at=getattr(event, "timestamp", datetime.now(timezone.utc)),
            )
            session.add(job)
        else:
            job.status = "OPEN"
            job.title = getattr(event, "title", job.title)
            job.skills_tags = getattr(event, "skills_tags", job.skills_tags)

        if t_stats is not None:
            t_stats.job_count += 1
            t_stats.active_job_count += 1

    async def _handle_application_submitted(self, session: AsyncSession, event: Any) -> None:
        if hasattr(event, "job_id") and event.job_id:
            j_res = await session.execute(select(JobStats).where(JobStats.job_id == event.job_id))
            job = j_res.scalar_one_or_none()
            if job is not None:
                job.application_count += 1

        if hasattr(event, "tenant_id") and event.tenant_id:
            t_res = await session.execute(select(TenantStats).where(TenantStats.tenant_id == event.tenant_id))
            t_stats = t_res.scalar_one_or_none()
            if t_stats is not None:
                t_stats.application_count += 1

        if hasattr(event, "candidate_user_id") and event.candidate_user_id:
            u_res = await session.execute(select(UserStats).where(UserStats.user_id == event.candidate_user_id))
            u_stats = u_res.scalar_one_or_none()
            now = datetime.now(timezone.utc)
            if u_stats is None:
                u_stats = UserStats(
                    user_id=event.candidate_user_id,
                    tenant_id=getattr(event, "tenant_id", None),
                    account_type="candidate",
                    application_count=1,
                    last_active_at=now,
                    created_at=now,
                )
                session.add(u_stats)
            else:
                u_stats.application_count += 1
                u_stats.last_active_at = now

    async def _handle_interview_scheduled(self, session: AsyncSession, event: Any) -> None:
        session_id = event.session_id
        res = await session.execute(select(InterviewStats).where(InterviewStats.session_id == session_id))
        interview = res.scalar_one_or_none()
        if interview is None:
            interview = InterviewStats(
                session_id=session_id,
                tenant_id=event.tenant_id,
                job_id=getattr(event, "job_id", uuid.uuid4()),
                candidate_user_id=getattr(event, "candidate_user_id", uuid.uuid4()),
                interviewer_ids=[str(i) for i in getattr(event, "interviewer_ids", [])],
                status="SCHEDULED",
                scheduled_at=getattr(event, "scheduled_at", datetime.now(timezone.utc)),
            )
            session.add(interview)

        if hasattr(event, "tenant_id") and event.tenant_id:
            t_res = await session.execute(select(TenantStats).where(TenantStats.tenant_id == event.tenant_id))
            t_stats = t_res.scalar_one_or_none()
            if t_stats is not None:
                t_stats.interview_count += 1

    async def _handle_interview_started(self, session: AsyncSession, event: Any) -> None:
        res = await session.execute(select(InterviewStats).where(InterviewStats.session_id == event.session_id))
        interview = res.scalar_one_or_none()
        now = datetime.now(timezone.utc)
        if interview is not None:
            interview.status = "STARTED"
            interview.started_at = now

    async def _handle_interview_completed(self, session: AsyncSession, event: Any) -> None:
        res = await session.execute(select(InterviewStats).where(InterviewStats.session_id == event.session_id))
        interview = res.scalar_one_or_none()
        now = datetime.now(timezone.utc)
        if interview is not None:
            interview.status = "COMPLETED"
            interview.completed_at = now

    async def _handle_scorecard_generated(self, session: AsyncSession, event: Any) -> None:
        res = await session.execute(select(InterviewStats).where(InterviewStats.session_id == event.session_id))
        interview = res.scalar_one_or_none()
        if interview is not None:
            interview.scorecard_generated = True
            interview.recommendation = getattr(event, "overall_recommendation", "GENERATED")

    async def _handle_agent_invocation(self, session: AsyncSession, agent_name: str, event: Any) -> None:
        res = await session.execute(select(AgentStats).where(AgentStats.agent_name == agent_name))
        stats = res.scalar_one_or_none()
        now = datetime.now(timezone.utc)
        if stats is None:
            stats = AgentStats(
                agent_name=agent_name,
                invocations_count=1,
                last_invoked_at=now,
            )
            session.add(stats)
        else:
            stats.invocations_count += 1
            stats.last_invoked_at = now

    async def _handle_agent_integrity_flagged(self, session: AsyncSession, event: Any) -> None:
        if hasattr(event, "session_id") and event.session_id:
            res = await session.execute(select(InterviewStats).where(InterviewStats.session_id == event.session_id))
            interview = res.scalar_one_or_none()
            if interview is not None:
                interview.integrity_flagged = True

        await self._handle_agent_invocation(session, "integrity", event)

    async def _handle_agent_guardrail_triggered(self, session: AsyncSession, event: Any) -> None:
        action = getattr(event, "action_taken", "FLAGGED")
        layer = getattr(event, "guardrail_layer", getattr(event, "layer", 1))
        rule = getattr(event, "guardrail_rule", getattr(event, "rule", "guardrail"))
        agent_name = getattr(event, "agent_name", "unknown")

        log = GuardrailLog(
            log_id=uuid.uuid4(),
            agent_name=agent_name,
            layer=layer,
            rule=rule,
            action_taken=action,
            trigger_reason=getattr(event, "trigger_reason", None),
            tenant_id=getattr(event, "tenant_id", None),
            session_id=getattr(event, "session_id", None),
            trace_id=getattr(event, "trace_id", "unset"),
            timestamp=getattr(event, "timestamp", datetime.now(timezone.utc)),
        )
        session.add(log)

        res = await session.execute(select(AgentStats).where(AgentStats.agent_name == agent_name))
        stats = res.scalar_one_or_none()
        now = datetime.now(timezone.utc)
        is_blocked = 1 if action == "BLOCKED" else 0
        is_flagged = 1 if action in ("FLAGGED", "SANITIZED") else 0

        if stats is None:
            stats = AgentStats(
                agent_name=agent_name,
                invocations_count=0,
                guardrail_blocks_count=is_blocked,
                guardrail_flags_count=is_flagged,
                last_invoked_at=now,
            )
            session.add(stats)
        else:
            if is_blocked:
                stats.guardrail_blocks_count += 1
            elif is_flagged:
                stats.guardrail_flags_count += 1

    async def _handle_error_event(self, session: AsyncSession, topic: str, event: Any) -> None:
        error_log = ErrorLog(
            log_id=uuid.uuid4(),
            service_name=getattr(event, "service_name", topic.split(".")[0]),
            error_type=getattr(event, "error_type", topic),
            message=getattr(event, "message", str(event)),
            stack_trace=getattr(event, "stack_trace", None),
            trace_id=getattr(event, "trace_id", "unset"),
            tenant_id=getattr(event, "tenant_id", None),
            timestamp=getattr(event, "timestamp", datetime.now(timezone.utc)),
        )
        session.add(error_log)


async def run_consumer(session_factory: async_sessionmaker[AsyncSession], group_id: str) -> None:
    """Subscribes to every topic in Topics and dispatches to ReportingConsumer."""
    consumer = ReportingConsumer(session_factory)
    tasks = []

    for topic_enum in Topics:
        topic_value = topic_enum.value

        def _make_handler(t: str):
            async def _handler(evt: BaseEvent) -> None:
                await consumer.handle_event(t, evt)
            return _handler

        tasks.append(
            subscribe(
                topic_value,
                _make_handler(topic_value),
                group_id=f"{group_id}_{topic_value}",
            )
        )

    logger.info("Reporting Service subscribing to %d topics", len(tasks))
    await asyncio.gather(*tasks)
