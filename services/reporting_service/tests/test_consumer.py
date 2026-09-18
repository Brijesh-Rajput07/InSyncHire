# LOCATION: services/reporting_service/tests/test_consumer.py

"""
Tests for ReportingConsumer:
Verifies consumption across EVERY topic in insynchire_events.Topics,
ensuring audit trail logging, consumer lag tracking, and domain aggregates
(tenant_stats, user_stats, job_stats, interview_stats, agent_stats, guardrail_logs, error_logs).
"""

from __future__ import annotations

import asyncio
import uuid
from datetime import datetime, timezone

import pytest
from insynchire_events import Topics
from insynchire_events.schemas import (
    AgentCodeAnalyzedEvent,
    AgentGuardrailTriggeredEvent,
    AgentIntegrityFlaggedEvent,
    AgentQuestionSuggestedEvent,
    AgentRankingCompletedEvent,
    AgentScorecardReadyEvent,
    ApplicationSubmittedEvent,
    CandidateAdvancedEvent,
    CandidateRejectedEvent,
    ErrorCriticalEvent,
    ErrorWarningEvent,
    InterviewCompletedEvent,
    InterviewScheduledEvent,
    InterviewStartedEvent,
    JobPostedEvent,
    MigrationCompletedEvent,
    MigrationFailedEvent,
    ScorecardGeneratedEvent,
    TenantCreatedEvent,
    TenantSignupInitiatedEvent,
    TenantSuspendedEvent,
    UserInvitedEvent,
    UserRegisteredEvent,
)
from reporting_service.consumer import ReportingConsumer
from reporting_service.models import (
    AgentStats,
    AuditTrail,
    ErrorLog,
    GuardrailLog,
    InterviewStats,
    JobStats,
    KafkaConsumerLag,
    ReportingBase,
    TenantStats,
    UserStats,
)
from shared.db import make_engine, make_session_factory
from sqlalchemy import select


def test_tenant_lifecycle_events():
    async def _run():
        engine = make_engine("sqlite+aiosqlite:///:memory:")
        async with engine.begin() as conn:
            await conn.run_sync(ReportingBase.metadata.create_all)
        session_factory = make_session_factory(engine)
        consumer = ReportingConsumer(session_factory)

        tenant_id = uuid.uuid4()
        user_id = uuid.uuid4()
        trace_id = "trace-tenant-1"

        # 1. Tenant signup initiated
        e1 = TenantSignupInitiatedEvent(
            trace_id=trace_id,
            tenant_id=tenant_id,
            subdomain="acme",
            company_name="Acme Corp",
            company_domain="acme.com",
            created_by_user_id=user_id,
        )
        await consumer.handle_event(Topics.TENANT_SIGNUP_INITIATED.value, e1)

        async with session_factory() as s:
            t = (await s.execute(select(TenantStats).where(TenantStats.tenant_id == tenant_id))).scalar_one()
            assert t.status == "INITIATED"
            assert t.subdomain == "acme"
            assert t.company_name == "Acme Corp"

        # 2. Tenant created
        e2 = TenantCreatedEvent(
            trace_id=trace_id,
            tenant_id=tenant_id,
            subdomain="acme",
            company_domain="acme.com",
            plan="trial",
        )
        await consumer.handle_event(Topics.TENANT_CREATED.value, e2)

        async with session_factory() as s:
            t = (await s.execute(select(TenantStats).where(TenantStats.tenant_id == tenant_id))).scalar_one()
            assert t.status == "ACTIVE"

        # 3. Tenant suspended
        e3 = TenantSuspendedEvent(
            trace_id=trace_id,
            tenant_id=tenant_id,
            reason="Billing lapse",
            suspended_by=user_id,
        )
        await consumer.handle_event(Topics.TENANT_SUSPENDED.value, e3)

        async with session_factory() as s:
            t = (await s.execute(select(TenantStats).where(TenantStats.tenant_id == tenant_id))).scalar_one()
            assert t.status == "SUSPENDED"

            # Check audit trail recorded all 3 events
            audits = (await s.execute(select(AuditTrail).where(AuditTrail.tenant_id == tenant_id))).scalars().all()
            assert len(audits) == 3

            # Check consumer lag tracked
            lag1 = (await s.execute(select(KafkaConsumerLag).where(KafkaConsumerLag.topic == Topics.TENANT_SIGNUP_INITIATED.value))).scalar_one()
            assert lag1.processed_count == 1

        await engine.dispose()

    asyncio.run(_run())


def test_user_and_hiring_events():
    async def _run():
        engine = make_engine("sqlite+aiosqlite:///:memory:")
        async with engine.begin() as conn:
            await conn.run_sync(ReportingBase.metadata.create_all)
        session_factory = make_session_factory(engine)
        consumer = ReportingConsumer(session_factory)

        tenant_id = uuid.uuid4()
        user_id = uuid.uuid4()
        job_id = uuid.uuid4()
        app_id = uuid.uuid4()
        trace_id = "trace-hiring-1"

        # Initialize tenant via signup + created
        await consumer.handle_event(
            Topics.TENANT_SIGNUP_INITIATED.value,
            TenantSignupInitiatedEvent(
                trace_id=trace_id,
                tenant_id=tenant_id,
                subdomain="globex",
                company_name="Globex Corp",
                company_domain="globex.com",
                created_by_user_id=user_id,
            ),
        )
        await consumer.handle_event(
            Topics.TENANT_CREATED.value,
            TenantCreatedEvent(
                trace_id=trace_id,
                tenant_id=tenant_id,
                subdomain="globex",
                company_domain="globex.com",
            ),
        )

        # User registered
        await consumer.handle_event(
            Topics.USER_REGISTERED.value,
            UserRegisteredEvent(
                trace_id=trace_id, user_id=user_id, email="cand@test.com",
                account_type="candidate",
            ),
        )

        # User invited
        await consumer.handle_event(
            Topics.USER_INVITED.value,
            UserInvitedEvent(
                trace_id=trace_id, invite_id=uuid.uuid4(), email="recruiter@globex.com",
                role="recruiter", invited_by=user_id, tenant_id=tenant_id,
            ),
        )

        # Job posted
        await consumer.handle_event(
            Topics.JOB_POSTED.value,
            JobPostedEvent(
                trace_id=trace_id, tenant_id=tenant_id, job_id=job_id,
                org_id=uuid.uuid4(), title="Software Engineer", posted_by=user_id,
            ),
        )

        # Application submitted
        await consumer.handle_event(
            Topics.APPLICATION_SUBMITTED.value,
            ApplicationSubmittedEvent(
                trace_id=trace_id, tenant_id=tenant_id, application_id=app_id,
                job_id=job_id, candidate_user_id=user_id, resume_id=uuid.uuid4(),
            ),
        )

        # Candidate advanced & rejected
        await consumer.handle_event(
            Topics.CANDIDATE_ADVANCED.value,
            CandidateAdvancedEvent(
                trace_id=trace_id, tenant_id=tenant_id, application_id=app_id,
                job_id=job_id, candidate_user_id=user_id, new_stage="INTERVIEW",
                advanced_by=user_id,
            ),
        )
        await consumer.handle_event(
            Topics.CANDIDATE_REJECTED.value,
            CandidateRejectedEvent(
                trace_id=trace_id, tenant_id=tenant_id, application_id=app_id,
                job_id=job_id, candidate_user_id=user_id, rejected_by=user_id,
                reason="Position filled",
            ),
        )

        async with session_factory() as s:
            t = (await s.execute(select(TenantStats).where(TenantStats.tenant_id == tenant_id))).scalar_one()
            assert t.user_count == 1
            assert t.job_count == 1
            assert t.active_job_count == 1
            assert t.application_count == 1

            u = (await s.execute(select(UserStats).where(UserStats.user_id == user_id))).scalar_one()
            assert u.application_count == 1
            assert u.account_type == "candidate"

            j = (await s.execute(select(JobStats).where(JobStats.job_id == job_id))).scalar_one()
            assert j.status == "OPEN"
            assert j.application_count == 1
            assert j.company_name == "Globex Corp"
            assert j.tenant_subdomain == "globex"

        await engine.dispose()

    asyncio.run(_run())


def test_interview_and_agent_events():
    async def _run():
        engine = make_engine("sqlite+aiosqlite:///:memory:")
        async with engine.begin() as conn:
            await conn.run_sync(ReportingBase.metadata.create_all)
        session_factory = make_session_factory(engine)
        consumer = ReportingConsumer(session_factory)

        tenant_id = uuid.uuid4()
        session_id = uuid.uuid4()
        job_id = uuid.uuid4()
        candidate_id = uuid.uuid4()
        interviewer_id = uuid.uuid4()
        trace_id = "trace-interview-1"

        # Pre-seed tenant
        await consumer.handle_event(
            Topics.TENANT_SIGNUP_INITIATED.value,
            TenantSignupInitiatedEvent(
                trace_id=trace_id, tenant_id=tenant_id, subdomain="acme",
                company_name="Acme", company_domain="acme.com", created_by_user_id=interviewer_id,
            ),
        )
        await consumer.handle_event(
            Topics.TENANT_CREATED.value,
            TenantCreatedEvent(
                trace_id=trace_id, tenant_id=tenant_id, subdomain="acme",
                company_domain="acme.com",
            ),
        )

        # 1. Interview scheduled
        await consumer.handle_event(
            Topics.INTERVIEW_SCHEDULED.value,
            InterviewScheduledEvent(
                trace_id=trace_id, tenant_id=tenant_id, session_id=session_id,
                application_id=uuid.uuid4(), candidate_user_id=candidate_id,
                interviewer_ids=[interviewer_id], scheduled_at=datetime.now(timezone.utc),
            ),
        )

        # 2. Interview started
        await consumer.handle_event(
            Topics.INTERVIEW_STARTED.value,
            InterviewStartedEvent(
                trace_id=trace_id, tenant_id=tenant_id, session_id=session_id,
                started_at=datetime.now(timezone.utc),
            ),
        )

        # 3. Agent events during interview
        await consumer.handle_event(
            Topics.AGENT_CODE_ANALYZED.value,
            AgentCodeAnalyzedEvent(
                trace_id=trace_id, tenant_id=tenant_id, session_id=session_id,
                correctness_pct=85.0, passed_tests=5, failed_tests=1,
            ),
        )
        await consumer.handle_event(
            Topics.AGENT_QUESTION_SUGGESTED.value,
            AgentQuestionSuggestedEvent(
                trace_id=trace_id, tenant_id=tenant_id, session_id=session_id,
                question_id=uuid.uuid4(), difficulty="HARD",
            ),
        )
        await consumer.handle_event(
            Topics.AGENT_INTEGRITY_FLAGGED.value,
            AgentIntegrityFlaggedEvent(
                trace_id=trace_id, tenant_id=tenant_id, session_id=session_id,
                signal_type="MULTIPLE_FACES", confidence_score=0.92,
            ),
        )

        # Guardrail trigger: BLOCKED
        await consumer.handle_event(
            Topics.AGENT_GUARDRAIL_TRIGGERED.value,
            AgentGuardrailTriggeredEvent(
                trace_id=trace_id,
                agent_name="copilot_agent",
                guardrail_layer=3,
                guardrail_rule="proactive_code_suggestion_forbidden",
                input_hash="hash123",
                trigger_reason="Model attempted to complete solution without interviewer prompt",
                raw_flagged_content="def solution(): ...",
                action_taken="BLOCKED",
                session_id=session_id,
            ),
        )

        # 4. Interview completed
        await consumer.handle_event(
            Topics.INTERVIEW_COMPLETED.value,
            InterviewCompletedEvent(
                trace_id=trace_id, tenant_id=tenant_id, session_id=session_id,
                completed_at=datetime.now(timezone.utc), duration_seconds=3600,
            ),
        )

        # 5. Scorecard generated
        await consumer.handle_event(
            Topics.SCORECARD_GENERATED.value,
            ScorecardGeneratedEvent(
                trace_id=trace_id, tenant_id=tenant_id, scorecard_id=uuid.uuid4(),
                session_id=session_id, candidate_user_id=candidate_id,
                overall_recommendation="STRONG_YES", is_final=True,
            ),
        )

        # 6. Ranking agent completed
        await consumer.handle_event(
            Topics.AGENT_RANKING_COMPLETED.value,
            AgentRankingCompletedEvent(
                trace_id=trace_id, tenant_id=tenant_id, job_id=job_id,
                ranked_candidate_count=5,
            ),
        )

        async with session_factory() as s:
            interview = (await s.execute(select(InterviewStats).where(InterviewStats.session_id == session_id))).scalar_one()
            assert interview.status == "COMPLETED"
            assert interview.integrity_flagged is True
            assert interview.scorecard_generated is True
            assert interview.recommendation == "STRONG_YES"

            # Agent stats
            copilot_stats = (await s.execute(select(AgentStats).where(AgentStats.agent_name == "copilot_agent"))).scalar_one()
            assert copilot_stats.guardrail_blocks_count == 1

            code_stats = (await s.execute(select(AgentStats).where(AgentStats.agent_name == "code_analysis"))).scalar_one()
            assert code_stats.invocations_count == 1

            ranking_stats = (await s.execute(select(AgentStats).where(AgentStats.agent_name == "ranking"))).scalar_one()
            assert ranking_stats.invocations_count == 1

            # Guardrail log
            gl = (await s.execute(select(GuardrailLog).where(GuardrailLog.session_id == session_id))).scalar_one()
            assert gl.action_taken == "BLOCKED"
            assert gl.layer == 3
            assert gl.rule == "proactive_code_suggestion_forbidden"

        await engine.dispose()

    asyncio.run(_run())


def test_error_and_migration_events():
    async def _run():
        engine = make_engine("sqlite+aiosqlite:///:memory:")
        async with engine.begin() as conn:
            await conn.run_sync(ReportingBase.metadata.create_all)
        session_factory = make_session_factory(engine)
        consumer = ReportingConsumer(session_factory)

        trace_id = "trace-err-1"
        tenant_id = uuid.uuid4()

        # Error Critical
        await consumer.handle_event(
            Topics.ERROR_CRITICAL.value,
            ErrorCriticalEvent(
                trace_id=trace_id,
                service_name="auth_service",
                message="Redis connection failure",
                payload={"retry_count": 5},
            ),
        )

        # Error Warning
        await consumer.handle_event(
            Topics.ERROR_WARNING.value,
            ErrorWarningEvent(
                trace_id=trace_id,
                service_name="interview_service",
                message="WebSocket message dropped due to rate limit",
                payload={"session_id": str(uuid.uuid4())},
            ),
        )

        # Migration completed & failed
        await consumer.handle_event(
            Topics.MIGRATION_COMPLETED.value,
            MigrationCompletedEvent(
                trace_id=trace_id,
                tenant_id=tenant_id,
                alembic_version="0006_code_snapshots",
                duration_ms=1200,
            ),
        )
        await consumer.handle_event(
            Topics.MIGRATION_FAILED.value,
            MigrationFailedEvent(
                trace_id=trace_id,
                tenant_id=tenant_id,
                attempted_alembic_version="0007_test",
                error_message="Table already exists",
            ),
        )

        async with session_factory() as s:
            errors = (await s.execute(select(ErrorLog))).scalars().all()
            assert len(errors) >= 3  # critical, warning, migration failed

            services = {e.service_name for e in errors}
            assert "auth_service" in services
            assert "interview_service" in services

            # Check audit trail records migration completed
            mig_audit = (await s.execute(select(AuditTrail).where(AuditTrail.event_type == Topics.MIGRATION_COMPLETED.value))).scalar_one_or_none()
            assert mig_audit is not None

        await engine.dispose()

    asyncio.run(_run())
