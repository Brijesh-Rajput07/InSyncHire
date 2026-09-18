# LOCATION: services/reporting_service/tests/test_admin_api.py

"""
Tests for Reporting Service admin API surface (/admin/*).
Enforces system_admin role RBAC (fail-closed on non-system_admin or unauthenticated).
Tests tenant list/stats, error logs, guardrail trigger summary, audit trail, overview, kafka-lag.
"""

from __future__ import annotations

import asyncio
import uuid
from datetime import datetime, timezone

import httpx
import pytest
from reporting_service import auth_dependency
from reporting_service.dependencies import get_reporting_session
from reporting_service.main import app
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
)
from shared.db import make_engine, make_session_factory

from .conftest import build_fake_redis, build_test_fingerprint, build_test_token_service


def test_health_check():
    async def _run():
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            r = await client.get("/health")
            assert r.status_code == 200
            assert r.json() == {"status": "healthy", "service": "reporting_service"}

    asyncio.run(_run())


def test_admin_routes_rbac_enforcement():
    async def _run():
        engine = make_engine("sqlite+aiosqlite:///:memory:")
        async with engine.begin() as conn:
            await conn.run_sync(ReportingBase.metadata.create_all)
        session_factory = make_session_factory(engine)

        async def _override_session():
            async with session_factory() as session:
                yield session

        app.dependency_overrides[get_reporting_session] = _override_session

        redis = build_fake_redis()
        token_service = build_test_token_service(redis)
        auth_dependency.configure(token_service)

        fingerprint = build_test_fingerprint()
        admin_tokens = await token_service.issue_token_pair(
            user_id=uuid.uuid4(), tenant_id=None, org_id=None, role="system_admin", fingerprint=fingerprint,
        )
        recruiter_tokens = await token_service.issue_token_pair(
            user_id=uuid.uuid4(), tenant_id=uuid.uuid4(), org_id=uuid.uuid4(), role="recruiter", fingerprint=fingerprint,
        )
        candidate_tokens = await token_service.issue_token_pair(
            user_id=uuid.uuid4(), tenant_id=None, org_id=None, role=None, fingerprint=fingerprint,
        )

        transport = httpx.ASGITransport(app=app)

        try:
            # 1. Unauthenticated request -> 401
            async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
                r = await client.get("/admin/tenants")
                assert r.status_code == 401, r.text

            # 2. Recruiter request -> 403
            async with httpx.AsyncClient(
                transport=transport, base_url="http://test", cookies={"insynchire_access": recruiter_tokens.access_token}
            ) as client:
                r = await client.get("/admin/tenants")
                assert r.status_code == 403, r.text

            # 3. Candidate request -> 403
            async with httpx.AsyncClient(
                transport=transport, base_url="http://test", cookies={"insynchire_access": candidate_tokens.access_token}
            ) as client:
                r = await client.get("/admin/overview")
                assert r.status_code == 403, r.text

            # 4. System Admin request -> 200
            async with httpx.AsyncClient(
                transport=transport, base_url="http://test", cookies={"insynchire_access": admin_tokens.access_token}
            ) as client:
                r = await client.get("/admin/tenants")
                assert r.status_code == 200, r.text
                assert isinstance(r.json(), list)

        finally:
            app.dependency_overrides.clear()
            await engine.dispose()

    asyncio.run(_run())


def test_admin_api_endpoints_with_seeded_data():
    async def _run():
        engine = make_engine("sqlite+aiosqlite:///:memory:")
        async with engine.begin() as conn:
            await conn.run_sync(ReportingBase.metadata.create_all)
        session_factory = make_session_factory(engine)

        tenant_id = uuid.uuid4()
        now = datetime.now(timezone.utc)

        # Seed data
        async with session_factory() as session:
            session.add(
                TenantStats(
                    tenant_id=tenant_id,
                    subdomain="megacorp",
                    company_name="MegaCorp Inc",
                    status="ACTIVE",
                    user_count=10,
                    job_count=5,
                    active_job_count=3,
                    application_count=20,
                    interview_count=4,
                    created_at=now,
                )
            )
            session.add(
                ErrorLog(
                    log_id=uuid.uuid4(),
                    service_name="interview_service",
                    error_type="WebSocketTimeout",
                    message="Connection timed out after 300s",
                    trace_id="trace-err-99",
                    tenant_id=tenant_id,
                    timestamp=now,
                )
            )
            session.add(
                GuardrailLog(
                    log_id=uuid.uuid4(),
                    agent_name="copilot_agent",
                    layer=3,
                    rule="proactive_code_suggestion_forbidden",
                    action_taken="BLOCKED",
                    trigger_reason="Model generated code block spontaneously",
                    tenant_id=tenant_id,
                    session_id=uuid.uuid4(),
                    trace_id="trace-gr-1",
                    timestamp=now,
                )
            )
            session.add(
                GuardrailLog(
                    log_id=uuid.uuid4(),
                    agent_name="interview_agent",
                    layer=2,
                    rule="salary_discussion_forbidden",
                    action_taken="FLAGGED",
                    trigger_reason="Interviewer mentioned compensation numbers",
                    tenant_id=tenant_id,
                    session_id=uuid.uuid4(),
                    trace_id="trace-gr-2",
                    timestamp=now,
                )
            )
            session.add(
                AuditTrail(
                    event_id=uuid.uuid4(),
                    event_type="tenant.created",
                    source_service="tenant_service",
                    actor_user_id=uuid.uuid4(),
                    tenant_id=tenant_id,
                    entity_type="tenant",
                    entity_id=str(tenant_id),
                    payload={"subdomain": "megacorp"},
                    trace_id="trace-audit-1",
                    timestamp=now,
                )
            )
            session.add(
                KafkaConsumerLag(
                    topic="tenant.created",
                    last_processed_offset=12,
                    processed_count=5,
                    last_event_timestamp=now,
                    updated_at=now,
                )
            )
            session.add(
                AgentStats(
                    agent_name="copilot_agent",
                    invocations_count=15,
                    guardrail_blocks_count=1,
                    guardrail_flags_count=0,
                    avg_latency_ms=120.5,
                    last_invoked_at=now,
                )
            )
            await session.commit()

        async def _override_session():
            async with session_factory() as session:
                yield session

        app.dependency_overrides[get_reporting_session] = _override_session

        redis = build_fake_redis()
        token_service = build_test_token_service(redis)
        auth_dependency.configure(token_service)

        fingerprint = build_test_fingerprint()
        admin_tokens = await token_service.issue_token_pair(
            user_id=uuid.uuid4(), tenant_id=None, org_id=None, role="system_admin", fingerprint=fingerprint,
        )

        transport = httpx.ASGITransport(app=app)

        try:
            async with httpx.AsyncClient(
                transport=transport, base_url="http://test", cookies={"insynchire_access": admin_tokens.access_token}
            ) as client:
                # 1. Tenants list & detail
                r_tenants = await client.get("/admin/tenants")
                assert r_tenants.status_code == 200
                tenants_data = r_tenants.json()
                assert len(tenants_data) == 1
                assert tenants_data[0]["subdomain"] == "megacorp"

                r_tenants_active = await client.get("/admin/tenants?status=ACTIVE")
                assert r_tenants_active.status_code == 200
                assert len(r_tenants_active.json()) == 1

                r_tenants_suspended = await client.get("/admin/tenants?status=SUSPENDED")
                assert r_tenants_suspended.status_code == 200
                assert len(r_tenants_suspended.json()) == 0

                r_single_tenant = await client.get(f"/admin/tenants/{tenant_id}")
                assert r_single_tenant.status_code == 200
                assert r_single_tenant.json()["company_name"] == "MegaCorp Inc"

                r_unknown_tenant = await client.get(f"/admin/tenants/{uuid.uuid4()}")
                assert r_unknown_tenant.status_code == 404

                # 2. Error logs
                r_errors = await client.get("/admin/errors")
                assert r_errors.status_code == 200
                errors_data = r_errors.json()
                assert len(errors_data) == 1
                assert errors_data[0]["service_name"] == "interview_service"

                # 3. Guardrails summary & logs
                r_guardrails = await client.get("/admin/guardrails")
                assert r_guardrails.status_code == 200
                gr_data = r_guardrails.json()
                assert gr_data["total_triggers"] == 2
                assert gr_data["total_blocked"] == 1
                assert gr_data["total_flagged"] == 1
                assert "proactive_code_suggestion_forbidden" in gr_data["by_rule"]

                r_gr_logs = await client.get("/admin/guardrails/logs?action_taken=BLOCKED")
                assert r_gr_logs.status_code == 200
                assert len(r_gr_logs.json()) == 1
                assert r_gr_logs.json()[0]["action_taken"] == "BLOCKED"

                # 4. Audit trail
                r_audit = await client.get("/admin/audit-trail")
                assert r_audit.status_code == 200
                assert len(r_audit.json()) == 1
                assert r_audit.json()[0]["event_type"] == "tenant.created"

                # 5. System Overview
                r_overview = await client.get("/admin/overview")
                assert r_overview.status_code == 200
                overview = r_overview.json()
                assert overview["total_tenants"] == 1
                assert overview["active_tenants"] == 1
                assert overview["total_jobs"] == 5
                assert overview["open_jobs"] == 3
                assert overview["total_errors"] == 1
                assert overview["total_guardrail_blocks"] == 1
                assert len(overview["agents"]) == 1

                # 6. Kafka consumer lag
                r_lag = await client.get("/admin/kafka-lag")
                assert r_lag.status_code == 200
                lag_list = r_lag.json()
                assert len(lag_list) == 1
                assert lag_list[0]["topic"] == "tenant.created"
                assert lag_list[0]["processed_count"] == 5

        finally:
            app.dependency_overrides.clear()
            await engine.dispose()

    asyncio.run(_run())
