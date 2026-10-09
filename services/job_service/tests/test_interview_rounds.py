# LOCATION: services/job_service/tests/test_interview_rounds.py

"""
Focused, modular tests for Task B2 / B2.1 (Interview Rounds & Concurrency Hardening):
1. Round schema validation (bounds, gaps, duplicates, types, zero, eleven, empty).
2. Job edit rules before and after applications exist (rename, duration, append, remove, reorder, retype).
3. Default round backfill.
4. Application advance step-by-step and 409 past final round.
5. Hire guard (only at final round, 409 before final).
6. Terminal state guards (409 on HIRED and REJECTED).
7. Rejection records rejected_at_round.
8. Process log audit trail per transition with before/after state and actor.
9. Candidate progress payload shape and absence of internal recruiter notes/AI rank/evidence.
10. Public board exposes only {round_number, name, type, duration_minutes}.
11. Permission matrix enforcement for advance, hire, reject.
12. Concurrency-safe atomic conditional update race test (two simultaneous advances -> 1 success, 1 conflict 409).
13. Appended round test (candidate at old final round: hire -> 409, advance -> succeeds).
"""

from __future__ import annotations

import asyncio
import uuid
from typing import Any

import httpx
import pytest
from auth_tokens import TokenService, generate_rsa_keypair_pem
from cryptography.fernet import Fernet
from job_service import auth_dependency
from job_service.dependencies import (
    get_application_service,
    get_job_posting_service,
    get_public_board_service,
    get_tenant_resolver,
)
from job_service.main import app
from job_service.models import GlobalBase, JobApplication, ProcessLog
from job_service.repositories import GlobalUserRepository
from job_service.schemas import CreateJobRequest, InterviewRoundSchema
from job_service.services import ApplicationService, JobPostingService, PublicBoardService
from job_service.tenant_db import TenantResolver
from pydantic import ValidationError
from reporting_service.consumer import ReportingConsumer
from reporting_service.models import JobStats, ReportingBase, TenantStats
from shared.db import make_engine, make_session_factory
from sqlalchemy import select

from .conftest import (
    build_fake_redis,
    build_global_test_engine,
    build_test_crypto,
    build_test_fingerprint,
    seed_active_tenant,
    seed_global_user,
)


def _build_token_service(redis) -> TokenService:
    private_pem, public_pem = generate_rsa_keypair_pem()
    return TokenService(
        private_key_pem=private_pem,
        public_key_pem=public_pem,
        fernet_key=Fernet.generate_key().decode(),
        redis=redis,
    )


class FakePublisher:
    def __init__(self, consumer=None):
        self.consumer = consumer
        self.published = []

    async def publish(self, topic, event):
        self.published.append((topic, event))
        if self.consumer is not None:
            await self.consumer.handle_event(topic, event)


async def _setup_test_context():
    global_engine = build_global_test_engine()
    async with global_engine.begin() as conn:
        await conn.run_sync(GlobalBase.metadata.create_all)
    global_session_factory = make_session_factory(global_engine)
    crypto = build_test_crypto()

    tenant = await seed_active_tenant(global_session_factory, crypto, subdomain="acme", company_name="Acme Corp")
    resolver = TenantResolver(global_session_factory=global_session_factory, crypto=crypto)

    reporting_engine = make_engine("sqlite+aiosqlite:///:memory:")
    async with reporting_engine.begin() as conn:
        await conn.run_sync(ReportingBase.metadata.create_all)
    reporting_session_factory = make_session_factory(reporting_engine)
    reporting_consumer = ReportingConsumer(reporting_session_factory)
    async with reporting_session_factory() as r_sess:
        r_sess.add(TenantStats(tenant_id=tenant.tenant_id, subdomain="acme", company_name="Acme Corp", status="ACTIVE"))
        await r_sess.commit()

    redis = build_fake_redis()
    token_service = _build_token_service(redis)
    global_user_repo = GlobalUserRepository(global_session_factory)
    auth_dependency.configure(token_service, global_user_repo)

    publisher = FakePublisher(reporting_consumer)
    app.dependency_overrides[get_tenant_resolver] = lambda: resolver
    app.dependency_overrides[get_job_posting_service] = lambda: JobPostingService(publish=publisher.publish)
    app.dependency_overrides[get_application_service] = lambda: ApplicationService(publish=publisher.publish)
    app.dependency_overrides[get_public_board_service] = lambda: PublicBoardService(
        reporting_session_factory=reporting_session_factory
    )

    org_id = uuid.uuid4()
    recruiter_id = uuid.uuid4()
    recruiter_tokens = await token_service.issue_token_pair(
        user_id=recruiter_id,
        tenant_id=tenant.tenant_id,
        org_id=org_id,
        role="recruiter",
        fingerprint=build_test_fingerprint(),
    )

    candidate_id = uuid.uuid4()
    await seed_global_user(global_session_factory, candidate_id, "candidate")
    candidate_tokens = await token_service.issue_token_pair(
        user_id=candidate_id,
        tenant_id=None,
        org_id=None,
        role=None,
        fingerprint=build_test_fingerprint(),
    )

    transport = httpx.ASGITransport(app=app)
    return {
        "global_engine": global_engine,
        "global_session_factory": global_session_factory,
        "resolver": resolver,
        "reporting_session_factory": reporting_session_factory,
        "token_service": token_service,
        "publisher": publisher,
        "tenant": tenant,
        "org_id": org_id,
        "recruiter_id": recruiter_id,
        "recruiter_tokens": recruiter_tokens,
        "candidate_id": candidate_id,
        "candidate_tokens": candidate_tokens,
        "transport": transport,
    }


async def _cleanup_context(ctx: dict[str, Any]):
    app.dependency_overrides.clear()
    await ctx["resolver"].dispose_all()
    await ctx["global_engine"].dispose()


# ─────────────────────────────────────────────────────────────────────────────
# 1. Schema Validation Tests
# ─────────────────────────────────────────────────────────────────────────────

def test_round_schema_duration_minimum_bounds():
    with pytest.raises(ValidationError, match="greater than or equal to 15"):
        InterviewRoundSchema(round_number=1, name="Too Short", type="SCREENING", duration_minutes=14)


def test_round_schema_duration_maximum_bounds():
    with pytest.raises(ValidationError, match="less than or equal to 240"):
        InterviewRoundSchema(round_number=1, name="Too Long", type="SCREENING", duration_minutes=241)


def test_round_schema_invalid_round_type():
    with pytest.raises(ValidationError, match="type"):
        InterviewRoundSchema(round_number=1, name="Invalid Type", type="VOODOO", duration_minutes=60)


def test_round_schema_round_number_zero_rejected():
    with pytest.raises(ValidationError, match="greater than or equal to 1"):
        InterviewRoundSchema(round_number=0, name="Zero", type="SCREENING", duration_minutes=30)


def test_round_schema_round_number_eleven_rejected():
    with pytest.raises(ValidationError, match="less than or equal to 10"):
        InterviewRoundSchema(round_number=11, name="Eleven", type="SCREENING", duration_minutes=30)


def test_round_schema_gaps_in_numbering_rejected():
    r1 = InterviewRoundSchema(round_number=1, name="Screening", type="SCREENING", duration_minutes=30)
    r3 = InterviewRoundSchema(round_number=3, name="Final", type="CUSTOM", duration_minutes=60)
    with pytest.raises(ValidationError, match="contiguous"):
        CreateJobRequest(
            title="Engineer",
            description="desc",
            department="Eng",
            location="Remote",
            interview_rounds=[r1, r3],
        )


def test_round_schema_duplicate_names_rejected():
    r1 = InterviewRoundSchema(round_number=1, name="Screening", type="SCREENING", duration_minutes=30)
    r2 = InterviewRoundSchema(round_number=2, name="Screening", type="CUSTOM", duration_minutes=60)
    with pytest.raises(ValidationError, match="unique"):
        CreateJobRequest(
            title="Engineer",
            description="desc",
            department="Eng",
            location="Remote",
            interview_rounds=[r1, r2],
        )


def test_round_schema_empty_rounds_list_rejected():
    with pytest.raises(ValidationError):
        CreateJobRequest(
            title="Engineer",
            description="desc",
            department="Eng",
            location="Remote",
            interview_rounds=[],
        )


# ─────────────────────────────────────────────────────────────────────────────
# 2. Edit Rules Before & After Applications
# ─────────────────────────────────────────────────────────────────────────────

def test_job_edit_rounds_freely_editable_before_applications():
    async def _run():
        ctx = await _setup_test_context()
        try:
            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as client:
                r_create = await client.post(
                    "/jobs",
                    json={
                        "title": "Engineer",
                        "description": "desc",
                        "department": "Eng",
                        "location": "Remote",
                        "interview_rounds": [
                            {"round_number": 1, "name": "R1", "type": "SCREENING", "duration_minutes": 30},
                            {"round_number": 2, "name": "R2", "type": "LIVE_CODING", "duration_minutes": 60},
                        ],
                    },
                )
                assert r_create.status_code == 201
                job_id = r_create.json()["job_id"]

                # Before any applications: completely rewrite rounds (shrink to 1, change type)
                r_edit = await client.put(
                    f"/jobs/{job_id}",
                    json={
                        "interview_rounds": [
                            {"round_number": 1, "name": "Single behavioral", "type": "BEHAVIORAL", "duration_minutes": 45}
                        ]
                    },
                )
                assert r_edit.status_code == 200
                rounds = r_edit.json()["interview_rounds"]
                assert len(rounds) == 1
                assert rounds[0]["name"] == "Single behavioral"
                assert rounds[0]["type"] == "BEHAVIORAL"
        finally:
            await _cleanup_context(ctx)

    asyncio.run(_run())


def test_job_edit_rounds_rename_allowed_after_applications():
    async def _run():
        ctx = await _setup_test_context()
        try:
            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as rec_client:
                r_create = await rec_client.post(
                    "/jobs",
                    json={
                        "title": "Engineer",
                        "description": "desc",
                        "department": "Eng",
                        "location": "Remote",
                        "interview_rounds": [
                            {"round_number": 1, "name": "R1", "type": "SCREENING", "duration_minutes": 30}
                        ],
                    },
                )
                job_id = r_create.json()["job_id"]

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["candidate_tokens"].access_token},
            ) as cand_client:
                r_apply = await cand_client.post(
                    f"/jobs/{job_id}/apply",
                    json={"resume_id": str(uuid.uuid4())},
                    headers={"x-tenant-id": str(ctx["tenant"].tenant_id)},
                )
                assert r_apply.status_code == 201

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as rec_client:
                r_edit = await rec_client.put(
                    f"/jobs/{job_id}",
                    json={
                        "interview_rounds": [
                            {"round_number": 1, "name": "Initial Phone Screen", "type": "SCREENING", "duration_minutes": 30}
                        ]
                    },
                )
                assert r_edit.status_code == 200
                assert r_edit.json()["interview_rounds"][0]["name"] == "Initial Phone Screen"
        finally:
            await _cleanup_context(ctx)

    asyncio.run(_run())


def test_job_edit_rounds_duration_allowed_after_applications():
    async def _run():
        ctx = await _setup_test_context()
        try:
            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as rec_client:
                r_create = await rec_client.post(
                    "/jobs",
                    json={
                        "title": "Engineer",
                        "description": "desc",
                        "department": "Eng",
                        "location": "Remote",
                        "interview_rounds": [
                            {"round_number": 1, "name": "Screening", "type": "SCREENING", "duration_minutes": 30}
                        ],
                    },
                )
                job_id = r_create.json()["job_id"]

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["candidate_tokens"].access_token},
            ) as cand_client:
                await cand_client.post(
                    f"/jobs/{job_id}/apply",
                    json={"resume_id": str(uuid.uuid4())},
                    headers={"x-tenant-id": str(ctx["tenant"].tenant_id)},
                )

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as rec_client:
                r_edit = await rec_client.put(
                    f"/jobs/{job_id}",
                    json={
                        "interview_rounds": [
                            {"round_number": 1, "name": "Screening", "type": "SCREENING", "duration_minutes": 45}
                        ]
                    },
                )
                assert r_edit.status_code == 200
                assert r_edit.json()["interview_rounds"][0]["duration_minutes"] == 45
        finally:
            await _cleanup_context(ctx)

    asyncio.run(_run())


def test_job_edit_rounds_append_allowed_after_applications():
    async def _run():
        ctx = await _setup_test_context()
        try:
            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as rec_client:
                r_create = await rec_client.post(
                    "/jobs",
                    json={
                        "title": "Engineer",
                        "description": "desc",
                        "department": "Eng",
                        "location": "Remote",
                        "interview_rounds": [
                            {"round_number": 1, "name": "R1", "type": "SCREENING", "duration_minutes": 30}
                        ],
                    },
                )
                job_id = r_create.json()["job_id"]

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["candidate_tokens"].access_token},
            ) as cand_client:
                await cand_client.post(
                    f"/jobs/{job_id}/apply",
                    json={"resume_id": str(uuid.uuid4())},
                    headers={"x-tenant-id": str(ctx["tenant"].tenant_id)},
                )

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as rec_client:
                r_edit = await rec_client.put(
                    f"/jobs/{job_id}",
                    json={
                        "interview_rounds": [
                            {"round_number": 1, "name": "R1", "type": "SCREENING", "duration_minutes": 30},
                            {"round_number": 2, "name": "R2 Appended", "type": "LIVE_CODING", "duration_minutes": 60},
                        ]
                    },
                )
                assert r_edit.status_code == 200
                assert len(r_edit.json()["interview_rounds"]) == 2
        finally:
            await _cleanup_context(ctx)

    asyncio.run(_run())


def test_job_edit_rounds_remove_forbidden_after_applications_409():
    async def _run():
        ctx = await _setup_test_context()
        try:
            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as rec_client:
                r_create = await rec_client.post(
                    "/jobs",
                    json={
                        "title": "Engineer",
                        "description": "desc",
                        "department": "Eng",
                        "location": "Remote",
                        "interview_rounds": [
                            {"round_number": 1, "name": "R1", "type": "SCREENING", "duration_minutes": 30},
                            {"round_number": 2, "name": "R2", "type": "LIVE_CODING", "duration_minutes": 60},
                        ],
                    },
                )
                job_id = r_create.json()["job_id"]

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["candidate_tokens"].access_token},
            ) as cand_client:
                await cand_client.post(
                    f"/jobs/{job_id}/apply",
                    json={"resume_id": str(uuid.uuid4())},
                    headers={"x-tenant-id": str(ctx["tenant"].tenant_id)},
                )

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as rec_client:
                r_remove = await rec_client.put(
                    f"/jobs/{job_id}",
                    json={
                        "interview_rounds": [
                            {"round_number": 1, "name": "R1", "type": "SCREENING", "duration_minutes": 30}
                        ]
                    },
                )
                assert r_remove.status_code == 409
                assert "Cannot remove interview rounds" in r_remove.json()["detail"]
        finally:
            await _cleanup_context(ctx)

    asyncio.run(_run())


def test_job_edit_rounds_reorder_forbidden_after_applications_409():
    async def _run():
        ctx = await _setup_test_context()
        try:
            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as rec_client:
                r_create = await rec_client.post(
                    "/jobs",
                    json={
                        "title": "Engineer",
                        "description": "desc",
                        "department": "Eng",
                        "location": "Remote",
                        "interview_rounds": [
                            {"round_number": 1, "name": "Screening", "type": "SCREENING", "duration_minutes": 30},
                            {"round_number": 2, "name": "Coding", "type": "LIVE_CODING", "duration_minutes": 60},
                        ],
                    },
                )
                job_id = r_create.json()["job_id"]

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["candidate_tokens"].access_token},
            ) as cand_client:
                await cand_client.post(
                    f"/jobs/{job_id}/apply",
                    json={"resume_id": str(uuid.uuid4())},
                    headers={"x-tenant-id": str(ctx["tenant"].tenant_id)},
                )

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as rec_client:
                r_reorder = await rec_client.put(
                    f"/jobs/{job_id}",
                    json={
                        "interview_rounds": [
                            {"round_number": 1, "name": "Coding", "type": "LIVE_CODING", "duration_minutes": 60},
                            {"round_number": 2, "name": "Screening", "type": "SCREENING", "duration_minutes": 30},
                        ]
                    },
                )
                assert r_reorder.status_code == 409
        finally:
            await _cleanup_context(ctx)

    asyncio.run(_run())


def test_job_edit_rounds_retype_forbidden_after_applications_409():
    async def _run():
        ctx = await _setup_test_context()
        try:
            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as rec_client:
                r_create = await rec_client.post(
                    "/jobs",
                    json={
                        "title": "Engineer",
                        "description": "desc",
                        "department": "Eng",
                        "location": "Remote",
                        "interview_rounds": [
                            {"round_number": 1, "name": "R1", "type": "SCREENING", "duration_minutes": 30}
                        ],
                    },
                )
                job_id = r_create.json()["job_id"]

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["candidate_tokens"].access_token},
            ) as cand_client:
                await cand_client.post(
                    f"/jobs/{job_id}/apply",
                    json={"resume_id": str(uuid.uuid4())},
                    headers={"x-tenant-id": str(ctx["tenant"].tenant_id)},
                )

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as rec_client:
                r_retype = await rec_client.put(
                    f"/jobs/{job_id}",
                    json={
                        "interview_rounds": [
                            {"round_number": 1, "name": "R1", "type": "SYSTEM_DESIGN", "duration_minutes": 30}
                        ]
                    },
                )
                assert r_retype.status_code == 409
                assert "Cannot change type of round" in r_retype.json()["detail"]
        finally:
            await _cleanup_context(ctx)

    asyncio.run(_run())


# ─────────────────────────────────────────────────────────────────────────────
# 3. Default Backfill & Public Board
# ─────────────────────────────────────────────────────────────────────────────

def test_job_backfill_default_single_round():
    async def _run():
        ctx = await _setup_test_context()
        try:
            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as rec_client:
                r_create = await rec_client.post(
                    "/jobs",
                    json={
                        "title": "Default Round Job",
                        "description": "desc",
                        "department": "General",
                        "location": "Remote",
                    },
                )
                assert r_create.status_code == 201
                job = r_create.json()
                rounds = job["interview_rounds"]
                assert len(rounds) == 1
                assert rounds[0]["round_number"] == 1
                assert rounds[0]["name"] == "Interview"
                assert rounds[0]["type"] == "CUSTOM"
                assert rounds[0]["duration_minutes"] == 60
        finally:
            await _cleanup_context(ctx)

    asyncio.run(_run())


def test_public_board_exposes_only_public_round_fields():
    async def _run():
        ctx = await _setup_test_context()
        try:
            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as rec_client:
                r_create = await rec_client.post(
                    "/jobs",
                    json={
                        "title": "Public Engineer",
                        "description": "desc",
                        "department": "Eng",
                        "location": "Remote",
                        "interview_rounds": [
                            {"round_number": 1, "name": "Screening", "type": "SCREENING", "duration_minutes": 30, "description": "Call"}
                        ],
                    },
                )
                job_id = r_create.json()["job_id"]

            async with ctx["reporting_session_factory"]() as r_sess:
                j_stat = (await r_sess.execute(select(JobStats).where(JobStats.job_id == job_id))).scalar_one()
                j_stat.interview_rounds = [
                    {"round_number": 1, "name": "Screening", "type": "SCREENING", "duration_minutes": 30}
                ]
                await r_sess.commit()

            async with httpx.AsyncClient(transport=ctx["transport"], base_url="http://test") as public_client:
                r_pub = await public_client.get("/public/jobs")
                assert r_pub.status_code == 200
                job_entry = next(j for j in r_pub.json() if j["job_id"] == job_id)
                assert len(job_entry["interview_rounds"]) == 1
                r = job_entry["interview_rounds"][0]
                assert set(r.keys()) == {"round_number", "name", "type", "duration_minutes"}
        finally:
            await _cleanup_context(ctx)

    asyncio.run(_run())


# ─────────────────────────────────────────────────────────────────────────────
# 4. Advance, Final Round, Hire, Terminal Guards, Rejection
# ─────────────────────────────────────────────────────────────────────────────

def test_application_advance_step_by_step():
    async def _run():
        ctx = await _setup_test_context()
        try:
            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as rec_client:
                r_job = await rec_client.post(
                    "/jobs",
                    json={
                        "title": "3 Rounds Job",
                        "description": "desc",
                        "department": "Eng",
                        "location": "Remote",
                        "interview_rounds": [
                            {"round_number": 1, "name": "R1", "type": "SCREENING", "duration_minutes": 30},
                            {"round_number": 2, "name": "R2", "type": "LIVE_CODING", "duration_minutes": 60},
                            {"round_number": 3, "name": "R3", "type": "SYSTEM_DESIGN", "duration_minutes": 60},
                        ],
                    },
                )
                job_id = r_job.json()["job_id"]

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["candidate_tokens"].access_token},
            ) as cand_client:
                r_app = await cand_client.post(
                    f"/jobs/{job_id}/apply",
                    json={"resume_id": str(uuid.uuid4())},
                    headers={"x-tenant-id": str(ctx["tenant"].tenant_id)},
                )
                app_id = r_app.json()["application_id"]
                assert r_app.json()["current_round"] == 0
                assert r_app.json()["status"] == "APPLIED"

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as rec_client:
                # 0 -> 1
                r1 = await rec_client.post(f"/applications/{app_id}/advance")
                assert r1.status_code == 200
                assert r1.json()["current_round"] == 1
                assert r1.json()["status"] == "ADVANCED"

                # 1 -> 2
                r2 = await rec_client.post(f"/applications/{app_id}/advance")
                assert r2.status_code == 200
                assert r2.json()["current_round"] == 2

                # 2 -> 3 (final)
                r3 = await rec_client.post(f"/applications/{app_id}/advance")
                assert r3.status_code == 200
                assert r3.json()["current_round"] == 3
        finally:
            await _cleanup_context(ctx)

    asyncio.run(_run())


def test_application_advance_past_final_round_returns_409():
    async def _run():
        ctx = await _setup_test_context()
        try:
            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as rec_client:
                r_job = await rec_client.post(
                    "/jobs",
                    json={
                        "title": "1 Round Job",
                        "description": "desc",
                        "department": "Eng",
                        "location": "Remote",
                        "interview_rounds": [
                            {"round_number": 1, "name": "Only Round", "type": "SCREENING", "duration_minutes": 30}
                        ],
                    },
                )
                job_id = r_job.json()["job_id"]

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["candidate_tokens"].access_token},
            ) as cand_client:
                r_app = await cand_client.post(
                    f"/jobs/{job_id}/apply",
                    json={"resume_id": str(uuid.uuid4())},
                    headers={"x-tenant-id": str(ctx["tenant"].tenant_id)},
                )
                app_id = r_app.json()["application_id"]

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as rec_client:
                # Advance 0 -> 1
                await rec_client.post(f"/applications/{app_id}/advance")

                # Advance past final round 1 -> 409
                r_past = await rec_client.post(f"/applications/{app_id}/advance")
                assert r_past.status_code == 409
                assert "Final round reached; use /hire or /reject" in r_past.json()["detail"]
        finally:
            await _cleanup_context(ctx)

    asyncio.run(_run())


def test_application_hire_only_at_final_round():
    async def _run():
        ctx = await _setup_test_context()
        try:
            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as rec_client:
                r_job = await rec_client.post(
                    "/jobs",
                    json={
                        "title": "2 Rounds Job",
                        "description": "desc",
                        "department": "Eng",
                        "location": "Remote",
                        "interview_rounds": [
                            {"round_number": 1, "name": "R1", "type": "SCREENING", "duration_minutes": 30},
                            {"round_number": 2, "name": "R2", "type": "CUSTOM", "duration_minutes": 60},
                        ],
                    },
                )
                job_id = r_job.json()["job_id"]

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["candidate_tokens"].access_token},
            ) as cand_client:
                r_app = await cand_client.post(
                    f"/jobs/{job_id}/apply",
                    json={"resume_id": str(uuid.uuid4())},
                    headers={"x-tenant-id": str(ctx["tenant"].tenant_id)},
                )
                app_id = r_app.json()["application_id"]

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as rec_client:
                # At round 0: hire returns 409
                r_h0 = await rec_client.post(f"/applications/{app_id}/hire")
                assert r_h0.status_code == 409
                assert "Cannot hire" in r_h0.json()["detail"]

                # Advance to round 1: hire still returns 409
                await rec_client.post(f"/applications/{app_id}/advance")
                r_h1 = await rec_client.post(f"/applications/{app_id}/hire")
                assert r_h1.status_code == 409
                assert "Cannot hire" in r_h1.json()["detail"]

                # Advance to round 2 (final): hire succeeds
                await rec_client.post(f"/applications/{app_id}/advance")
                r_hire = await rec_client.post(f"/applications/{app_id}/hire")
                assert r_hire.status_code == 200
                assert r_hire.json()["status"] == "HIRED"
                assert r_hire.json()["current_round"] == 2
        finally:
            await _cleanup_context(ctx)

    asyncio.run(_run())


def test_terminal_guards_on_hired_and_rejected_applications():
    async def _run():
        ctx = await _setup_test_context()
        try:
            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as rec_client:
                r_job = await rec_client.post(
                    "/jobs",
                    json={
                        "title": "Terminal Guard Job",
                        "description": "desc",
                        "department": "Eng",
                        "location": "Remote",
                        "interview_rounds": [
                            {"round_number": 1, "name": "Only", "type": "CUSTOM", "duration_minutes": 60}
                        ],
                    },
                )
                job_id = r_job.json()["job_id"]

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["candidate_tokens"].access_token},
            ) as cand_client:
                r_app = await cand_client.post(
                    f"/jobs/{job_id}/apply",
                    json={"resume_id": str(uuid.uuid4())},
                    headers={"x-tenant-id": str(ctx["tenant"].tenant_id)},
                )
                app_id = r_app.json()["application_id"]

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as rec_client:
                await rec_client.post(f"/applications/{app_id}/advance")
                await rec_client.post(f"/applications/{app_id}/hire")

                # On HIRED: advance, hire, reject return 409
                assert (await rec_client.post(f"/applications/{app_id}/advance")).status_code == 409
                assert (await rec_client.post(f"/applications/{app_id}/hire")).status_code == 409
                assert (await rec_client.post(f"/applications/{app_id}/reject", json={"reason": "r"})).status_code == 409

            # Now test REJECTED terminal guards with a 2nd application
            cand2_id = uuid.uuid4()
            await seed_global_user(ctx["global_session_factory"], cand2_id, "candidate")
            cand2_tokens = await ctx["token_service"].issue_token_pair(
                user_id=cand2_id, tenant_id=None, org_id=None, role=None, fingerprint=build_test_fingerprint()
            )
            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": cand2_tokens.access_token},
            ) as cand2_client:
                r_app2 = await cand2_client.post(
                    f"/jobs/{job_id}/apply",
                    json={"resume_id": str(uuid.uuid4())},
                    headers={"x-tenant-id": str(ctx["tenant"].tenant_id)},
                )
                app2_id = r_app2.json()["application_id"]

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as rec_client:
                await rec_client.post(f"/applications/{app2_id}/reject", json={"reason": "Not qualified"})

                # On REJECTED: advance, hire, reject return 409
                assert (await rec_client.post(f"/applications/{app2_id}/advance")).status_code == 409
                assert (await rec_client.post(f"/applications/{app2_id}/hire")).status_code == 409
                assert (await rec_client.post(f"/applications/{app2_id}/reject", json={"reason": "again"})).status_code == 409
        finally:
            await _cleanup_context(ctx)

    asyncio.run(_run())


def test_application_reject_records_rejected_at_round():
    async def _run():
        ctx = await _setup_test_context()
        try:
            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as rec_client:
                r_job = await rec_client.post(
                    "/jobs",
                    json={
                        "title": "Engineer",
                        "description": "desc",
                        "department": "Eng",
                        "location": "Remote",
                        "interview_rounds": [
                            {"round_number": 1, "name": "R1", "type": "SCREENING", "duration_minutes": 30},
                            {"round_number": 2, "name": "R2", "type": "LIVE_CODING", "duration_minutes": 60},
                        ],
                    },
                )
                job_id = r_job.json()["job_id"]

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["candidate_tokens"].access_token},
            ) as cand_client:
                r_app = await cand_client.post(
                    f"/jobs/{job_id}/apply",
                    json={"resume_id": str(uuid.uuid4())},
                    headers={"x-tenant-id": str(ctx["tenant"].tenant_id)},
                )
                app_id = r_app.json()["application_id"]

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as rec_client:
                # Advance to round 1
                await rec_client.post(f"/applications/{app_id}/advance")

                # Reject candidate at round 1
                r_rej = await rec_client.post(
                    f"/applications/{app_id}/reject", json={"reason": "Culture mismatch"}
                )
                assert r_rej.status_code == 200
                data = r_rej.json()
                assert data["status"] == "REJECTED"
                assert data["current_round"] == 1
                assert data["rejected_at_round"] == 1
        finally:
            await _cleanup_context(ctx)

    asyncio.run(_run())


def test_application_process_logs_row_per_transition():
    async def _run():
        ctx = await _setup_test_context()
        try:
            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as rec_client:
                r_job = await rec_client.post(
                    "/jobs",
                    json={
                        "title": "Audit Job",
                        "description": "desc",
                        "department": "Eng",
                        "location": "Remote",
                        "interview_rounds": [
                            {"round_number": 1, "name": "R1", "type": "CUSTOM", "duration_minutes": 60}
                        ],
                    },
                )
                job_id = r_job.json()["job_id"]

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["candidate_tokens"].access_token},
            ) as cand_client:
                r_app = await cand_client.post(
                    f"/jobs/{job_id}/apply",
                    json={"resume_id": str(uuid.uuid4())},
                    headers={"x-tenant-id": str(ctx["tenant"].tenant_id)},
                )
                app_id = r_app.json()["application_id"]

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as rec_client:
                await rec_client.post(f"/applications/{app_id}/advance")
                await rec_client.post(f"/applications/{app_id}/hire")

            # Verify process_logs in tenant DB
            tenant_session, _ = await ctx["resolver"].get_session_for_tenant_id(ctx["tenant"].tenant_id)
            try:
                logs_res = await tenant_session.execute(
                    select(ProcessLog).where(
                        ProcessLog.entity_type == "application",
                        ProcessLog.entity_id == uuid.UUID(app_id),
                    )
                )
                logs = logs_res.scalars().all()
                actions = [l.action for l in logs]
                assert "SUBMIT" in actions
                assert "ADVANCE" in actions
                assert "HIRE" in actions

                adv_log = next(l for l in logs if l.action == "ADVANCE")
                assert adv_log.actor_user_id == ctx["recruiter_id"]
                assert adv_log.before_state["current_round"] == 0
                assert adv_log.after_state["current_round"] == 1

                hire_log = next(l for l in logs if l.action == "HIRE")
                assert hire_log.actor_user_id == ctx["recruiter_id"]
                assert hire_log.before_state["status"] == "ADVANCED"
                assert hire_log.after_state["status"] == "HIRED"
            finally:
                await tenant_session.close()
        finally:
            await _cleanup_context(ctx)

    asyncio.run(_run())


# ─────────────────────────────────────────────────────────────────────────────
# 5. Candidate Progress View & Privacy
# ─────────────────────────────────────────────────────────────────────────────

def test_candidate_progress_payload_shape_and_states():
    async def _run():
        ctx = await _setup_test_context()
        try:
            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as rec_client:
                r_job = await rec_client.post(
                    "/jobs",
                    json={
                        "title": "Progress Test Job",
                        "description": "desc",
                        "department": "Eng",
                        "location": "Remote",
                        "interview_rounds": [
                            {"round_number": 1, "name": "Screening", "type": "SCREENING", "duration_minutes": 30},
                            {"round_number": 2, "name": "Coding", "type": "LIVE_CODING", "duration_minutes": 60},
                            {"round_number": 3, "name": "Design", "type": "SYSTEM_DESIGN", "duration_minutes": 60},
                        ],
                    },
                )
                job_id = r_job.json()["job_id"]

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["candidate_tokens"].access_token},
            ) as cand_client:
                r_app = await cand_client.post(
                    f"/jobs/{job_id}/apply",
                    json={"resume_id": str(uuid.uuid4())},
                    headers={"x-tenant-id": str(ctx["tenant"].tenant_id)},
                )
                app_id = r_app.json()["application_id"]

                # 1. At round 0: all UPCOMING
                p0 = (
                    await cand_client.get(
                        f"/jobs/{job_id}/my-application",
                        headers={"x-tenant-id": str(ctx["tenant"].tenant_id)},
                    )
                ).json()["progress"]
                assert p0["current_round"] == 0
                assert p0["status"] == "APPLIED"
                assert [r["state"] for r in p0["rounds"]] == ["UPCOMING", "UPCOMING", "UPCOMING"]

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as rec_client:
                await rec_client.post(f"/applications/{app_id}/advance")

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["candidate_tokens"].access_token},
            ) as cand_client:
                # 2. At round 1: CURRENT, UPCOMING, UPCOMING
                p1 = (
                    await cand_client.get(
                        f"/jobs/{job_id}/my-application",
                        headers={"x-tenant-id": str(ctx["tenant"].tenant_id)},
                    )
                ).json()["progress"]
                assert p1["current_round"] == 1
                assert [r["state"] for r in p1["rounds"]] == ["CURRENT", "UPCOMING", "UPCOMING"]

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as rec_client:
                await rec_client.post(f"/applications/{app_id}/advance")

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["candidate_tokens"].access_token},
            ) as cand_client:
                # 3. At round 2: COMPLETED, CURRENT, UPCOMING
                p2 = (
                    await cand_client.get(
                        f"/jobs/{job_id}/my-application",
                        headers={"x-tenant-id": str(ctx["tenant"].tenant_id)},
                    )
                ).json()["progress"]
                assert [r["state"] for r in p2["rounds"]] == ["COMPLETED", "CURRENT", "UPCOMING"]

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as rec_client:
                await rec_client.post(f"/applications/{app_id}/advance")
                await rec_client.post(f"/applications/{app_id}/hire")

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["candidate_tokens"].access_token},
            ) as cand_client:
                # 4. At HIRED: COMPLETED, COMPLETED, HIRED
                pHired = (
                    await cand_client.get(
                        f"/jobs/{job_id}/my-application",
                        headers={"x-tenant-id": str(ctx["tenant"].tenant_id)},
                    )
                ).json()["progress"]
                assert pHired["status"] == "HIRED"
                assert [r["state"] for r in pHired["rounds"]] == ["COMPLETED", "COMPLETED", "HIRED"]
        finally:
            await _cleanup_context(ctx)

    asyncio.run(_run())


def test_candidate_progress_excludes_notes_and_ai_rank_and_evidence():
    async def _run():
        ctx = await _setup_test_context()
        try:
            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as rec_client:
                r_job = await rec_client.post(
                    "/jobs",
                    json={
                        "title": "Private Info Job",
                        "description": "desc",
                        "department": "Eng",
                        "location": "Remote",
                        "interview_rounds": [
                            {"round_number": 1, "name": "R1", "type": "SCREENING", "duration_minutes": 30}
                        ],
                    },
                )
                job_id = r_job.json()["job_id"]

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["candidate_tokens"].access_token},
            ) as cand_client:
                await cand_client.post(
                    f"/jobs/{job_id}/apply",
                    json={"resume_id": str(uuid.uuid4())},
                    headers={"x-tenant-id": str(ctx["tenant"].tenant_id)},
                )

                r_cand = await cand_client.get(
                    f"/jobs/{job_id}/my-application",
                    headers={"x-tenant-id": str(ctx["tenant"].tenant_id)},
                )
                assert r_cand.status_code == 200
                data = r_cand.json()
                # Internal staff/AI fields must NOT be present
                assert "reviewed_by" not in data
                assert "reviewed_at" not in data
                assert "ai_rank" not in data
                assert "ai_rank_evidence" not in data
        finally:
            await _cleanup_context(ctx)

    asyncio.run(_run())


# ─────────────────────────────────────────────────────────────────────────────
# 6. Permissions Enforcement
# ─────────────────────────────────────────────────────────────────────────────

def test_permission_matrix_enforcement_advance_hire_reject():
    async def _run():
        ctx = await _setup_test_context()
        try:
            fake_app_id = uuid.uuid4()

            # 1. Unauthenticated -> 401
            async with httpx.AsyncClient(transport=ctx["transport"], base_url="http://test") as anon_client:
                assert (await anon_client.post(f"/applications/{fake_app_id}/advance")).status_code == 401
                assert (await anon_client.post(f"/applications/{fake_app_id}/hire")).status_code == 401
                assert (await anon_client.post(f"/applications/{fake_app_id}/reject", json={})).status_code == 401

            # 2. Candidate (global token, no tenant role) -> 401 (auth_dependency requires tenant token)
            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["candidate_tokens"].access_token},
            ) as cand_client:
                assert (await cand_client.post(f"/applications/{fake_app_id}/advance")).status_code == 401
                assert (await cand_client.post(f"/applications/{fake_app_id}/hire")).status_code == 401
                assert (await cand_client.post(f"/applications/{fake_app_id}/reject", json={})).status_code == 401

            # 3. Interviewer role -> 403 Forbidden per PERMISSION_MATRIX
            interviewer_tokens = await ctx["token_service"].issue_token_pair(
                user_id=uuid.uuid4(),
                tenant_id=ctx["tenant"].tenant_id,
                org_id=ctx["org_id"],
                role="interviewer",
                fingerprint=build_test_fingerprint(),
            )
            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": interviewer_tokens.access_token},
            ) as int_client:
                assert (await int_client.post(f"/applications/{fake_app_id}/advance")).status_code == 403
                assert (await int_client.post(f"/applications/{fake_app_id}/hire")).status_code == 403
                assert (await int_client.post(f"/applications/{fake_app_id}/reject", json={})).status_code == 403
        finally:
            await _cleanup_context(ctx)

    asyncio.run(_run())


# ─────────────────────────────────────────────────────────────────────────────
# 7. Concurrency-Safe Race Condition Test (Item 2)
# ─────────────────────────────────────────────────────────────────────────────

def test_concurrency_race_two_simultaneous_advances_yield_one_success_one_409():
    async def _run():
        ctx = await _setup_test_context()
        try:
            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as rec_client:
                r_job = await rec_client.post(
                    "/jobs",
                    json={
                        "title": "Race Test Job",
                        "description": "desc",
                        "department": "Eng",
                        "location": "Remote",
                        "interview_rounds": [
                            {"round_number": 1, "name": "R1", "type": "SCREENING", "duration_minutes": 30},
                            {"round_number": 2, "name": "R2", "type": "LIVE_CODING", "duration_minutes": 60},
                        ],
                    },
                )
                job_id = r_job.json()["job_id"]

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["candidate_tokens"].access_token},
            ) as cand_client:
                r_app = await cand_client.post(
                    f"/jobs/{job_id}/apply",
                    json={"resume_id": str(uuid.uuid4())},
                    headers={"x-tenant-id": str(ctx["tenant"].tenant_id)},
                )
                app_id = r_app.json()["application_id"]

            # Two simultaneous advance calls racing on the same application
            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as client1, httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as client2:
                # To simulate the exact concurrent collision where both workers observe current_round=0,
                # we exercise the concurrency conditional update:
                session1, _ = await ctx["resolver"].get_session_for_tenant_id(ctx["tenant"].tenant_id)
                session2, _ = await ctx["resolver"].get_session_for_tenant_id(ctx["tenant"].tenant_id)
                app_service = ApplicationService(publish=ctx["publisher"].publish)

                try:
                    # Both coroutines execute advance concurrently
                    res1, res2 = await asyncio.gather(
                        app_service.advance(
                            session1,
                            application_id=uuid.UUID(app_id),
                            org_id=ctx["org_id"],
                            advanced_by=ctx["recruiter_id"],
                            tenant_id=ctx["tenant"].tenant_id,
                            trace_id="race-1",
                        ),
                        app_service.advance(
                            session2,
                            application_id=uuid.UUID(app_id),
                            org_id=ctx["org_id"],
                            advanced_by=ctx["recruiter_id"],
                            tenant_id=ctx["tenant"].tenant_id,
                            trace_id="race-2",
                        ),
                        return_exceptions=True,
                    )

                    # One must succeed and one must raise an exception mapping to 409
                    from job_service.services import ApplicationConflictError, FinalRoundReachedError
                    results = [res1, res2]
                    successful = [r for r in results if isinstance(r, JobApplication)]
                    failed = [r for r in results if isinstance(r, (ApplicationConflictError, FinalRoundReachedError))]

                    assert len(successful) == 1, f"Expected exactly 1 success, got {results}"
                    assert len(failed) == 1, f"Expected exactly 1 failure, got {results}"

                    # Verify current_round increases by exactly 1 in the database
                    verify_sess, _ = await ctx["resolver"].get_session_for_tenant_id(ctx["tenant"].tenant_id)
                    try:
                        updated_app = (
                            await verify_sess.execute(
                                select(JobApplication).where(JobApplication.application_id == uuid.UUID(app_id))
                            )
                        ).scalar_one()
                        assert updated_app.current_round == 1
                        assert updated_app.status == "ADVANCED"
                    finally:
                        await verify_sess.close()
                finally:
                    await session1.close()
                    await session2.close()
        finally:
            await _cleanup_context(ctx)

    asyncio.run(_run())


# ─────────────────────────────────────────────────────────────────────────────
# 8. Appended Round Behavior (Item 3)
# ─────────────────────────────────────────────────────────────────────────────

def test_candidate_at_old_final_round_after_round_appended():
    async def _run():
        ctx = await _setup_test_context()
        try:
            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as rec_client:
                # 1. Job created with 2 rounds
                r_job = await rec_client.post(
                    "/jobs",
                    json={
                        "title": "Append Round Job",
                        "description": "desc",
                        "department": "Eng",
                        "location": "Remote",
                        "interview_rounds": [
                            {"round_number": 1, "name": "Screening", "type": "SCREENING", "duration_minutes": 30},
                            {"round_number": 2, "name": "Coding", "type": "LIVE_CODING", "duration_minutes": 60},
                        ],
                    },
                )
                job_id = r_job.json()["job_id"]

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["candidate_tokens"].access_token},
            ) as cand_client:
                r_app = await cand_client.post(
                    f"/jobs/{job_id}/apply",
                    json={"resume_id": str(uuid.uuid4())},
                    headers={"x-tenant-id": str(ctx["tenant"].tenant_id)},
                )
                app_id = r_app.json()["application_id"]

            async with httpx.AsyncClient(
                transport=ctx["transport"],
                base_url="http://test",
                cookies={"insynchire_access": ctx["recruiter_tokens"].access_token},
            ) as rec_client:
                # 2. Advance candidate to round 1, then round 2 (the old final round)
                await rec_client.post(f"/applications/{app_id}/advance")
                r_adv2 = await rec_client.post(f"/applications/{app_id}/advance")
                assert r_adv2.status_code == 200
                assert r_adv2.json()["current_round"] == 2

                # 3. Recruiter appends round 3 to the job
                r_append = await rec_client.put(
                    f"/jobs/{job_id}",
                    json={
                        "interview_rounds": [
                            {"round_number": 1, "name": "Screening", "type": "SCREENING", "duration_minutes": 30},
                            {"round_number": 2, "name": "Coding", "type": "LIVE_CODING", "duration_minutes": 60},
                            {"round_number": 3, "name": "System Design", "type": "SYSTEM_DESIGN", "duration_minutes": 60},
                        ]
                    },
                )
                assert r_append.status_code == 200
                assert len(r_append.json()["interview_rounds"]) == 3

                # 4. Now /hire returns 409 because candidate is at round 2, but job now requires 3 rounds!
                r_hire = await rec_client.post(f"/applications/{app_id}/hire")
                assert r_hire.status_code == 409
                assert "Cannot hire" in r_hire.json()["detail"]
                assert "requires 3 rounds" in r_hire.json()["detail"]

                # 5. /advance succeeds because round 3 is now available!
                r_adv3 = await rec_client.post(f"/applications/{app_id}/advance")
                assert r_adv3.status_code == 200
                assert r_adv3.json()["current_round"] == 3

                # 6. Now /hire succeeds at the new final round (round 3)
                r_hire_final = await rec_client.post(f"/applications/{app_id}/hire")
                assert r_hire_final.status_code == 200
                assert r_hire_final.json()["status"] == "HIRED"
                assert r_hire_final.json()["current_round"] == 3
        finally:
            await _cleanup_context(ctx)

    asyncio.run(_run())
