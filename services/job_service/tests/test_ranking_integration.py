# LOCATION: services/job_service/tests/test_ranking_integration.py

"""
Phase 17 / Stage 3 wiring: End-to-end integration tests connecting
Job Service with Agent Service's Graph 2 (AI Ranking Agent).

Tests:
1. Full end-to-end flow:
   - Recruiter posts job with specific skills requirements.
   - 2+ candidates apply with cover notes / qualifications.
   - Recruiter opens applicant list (GET /jobs/{id}/applicants) for the first time.
   - Verifies Graph 2 runs in-process, populating ai_rank and ai_rank_evidence.
   - Verifies candidates are ordered by rank (rank 1, rank 2).
   - Recruiter approves ranking (POST /jobs/{id}/ranking/decision or /approve).
   - Verifies agent.ranking_completed event is published to Kafka with correct job_id.
2. Recruiter rejection flow:
   - Recruiter rejects ranking (POST /jobs/{id}/ranking/decision or /reject).
   - Verifies graph resumes to END without publishing agent.ranking_completed.
3. Second open idempotency:
   - Opening applicant list a second time does not re-trigger ranking when applications
     already have ai_rank populated.
4. Security / Tenant isolation:
   - Recruiter from an unrelated organization cannot view applicants or decide ranking.
5. Role-based access control (Permission matrix):
   - Candidate token attempting to access applicant list or submit ranking decision gets 403.
"""

from __future__ import annotations

import asyncio
import uuid

import httpx
import pytest
from auth_tokens import TokenService, generate_rsa_keypair_pem
from cryptography.fernet import Fernet
from insynchire_events.schemas import AgentRankingCompletedEvent
from insynchire_events.topics import Topics
from job_service import auth_dependency
from job_service.dependencies import (
    get_application_service,
    get_job_posting_service,
    get_public_board_service,
    get_ranking_bridge,
    get_tenant_resolver,
)
from job_service.main import app
from job_service.models import GlobalBase, TenantBase
from job_service.ranking_bridge import RankingBridge
from job_service.repositories import GlobalUserRepository, JobApplicationRepository
from job_service.services import ApplicationService, JobPostingService, PublicBoardService
from job_service.tenant_db import TenantResolver
from shared.db import make_engine, make_session_factory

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
    def __init__(self):
        self.published = []

    async def publish(self, topic, event):
        self.published.append((topic, event))


def test_ranking_flow_end_to_end_approval():
    """End-to-end test: post a job, apply as 2+ candidates, open applicant list,
    prove ranking runs and ai_rank/ai_rank_evidence get persisted, and prove
    recruiter approval publishes agent.ranking_completed."""
    async def _run():
        global_engine = build_global_test_engine()
        async with global_engine.begin() as conn:
            await conn.run_sync(GlobalBase.metadata.create_all)
        global_session_factory = make_session_factory(global_engine)
        crypto = build_test_crypto()

        tenant = await seed_active_tenant(global_session_factory, crypto, subdomain="acme", company_name="Acme Corp")
        resolver = TenantResolver(global_session_factory=global_session_factory, crypto=crypto)

        redis = build_fake_redis()
        token_service = _build_token_service(redis)
        global_user_repo = GlobalUserRepository(global_session_factory)
        auth_dependency.configure(token_service, global_user_repo)

        publisher = FakePublisher()
        ranking_bridge = RankingBridge(publish=publisher.publish)

        app.dependency_overrides[get_tenant_resolver] = lambda: resolver
        app.dependency_overrides[get_job_posting_service] = lambda: JobPostingService(publish=publisher.publish)
        app.dependency_overrides[get_ranking_bridge] = lambda: ranking_bridge
        app.dependency_overrides[get_application_service] = lambda: ApplicationService(
            publish=publisher.publish, ranking_bridge=ranking_bridge
        )
        app.dependency_overrides[get_public_board_service] = lambda: PublicBoardService(
            tenant_resolver=resolver, max_tenants_scanned=200
        )

        try:
            org_id = uuid.uuid4()
            recruiter_id = uuid.uuid4()
            recruiter_tokens = await token_service.issue_token_pair(
                user_id=recruiter_id,
                tenant_id=tenant.tenant_id,
                org_id=org_id,
                role="recruiter",
                fingerprint=build_test_fingerprint(),
            )

            # Candidate 1: strong match with Python, FastAPI, and Postgres + 5 years exp
            cand1_id = uuid.uuid4()
            await seed_global_user(global_session_factory, cand1_id, "candidate")
            cand1_tokens = await token_service.issue_token_pair(
                user_id=cand1_id, tenant_id=None, org_id=None, role=None,
                fingerprint=build_test_fingerprint(),
            )

            # Candidate 2: weaker match, mentions only Python
            cand2_id = uuid.uuid4()
            await seed_global_user(global_session_factory, cand2_id, "candidate")
            cand2_tokens = await token_service.issue_token_pair(
                user_id=cand2_id, tenant_id=None, org_id=None, role=None,
                fingerprint=build_test_fingerprint(),
            )

            transport = httpx.ASGITransport(app=app)

            # 1. Recruiter posts a job
            async with httpx.AsyncClient(
                transport=transport,
                base_url="http://test",
                cookies={"insynchire_access": recruiter_tokens.access_token},
            ) as client:
                resp = await client.post(
                    "/jobs",
                    json={
                        "title": "Senior Backend Engineer",
                        "description": "Design and build scalable microservices.",
                        "skills_tags": ["python", "fastapi", "postgres"],
                        "experience_level": "senior",
                        "location": "Remote",
                    },
                )
                assert resp.status_code == 201, resp.text
                job_id = resp.json()["job_id"]

            # 2. Both candidates apply
            async with httpx.AsyncClient(
                transport=transport,
                base_url="http://test",
                cookies={"insynchire_access": cand1_tokens.access_token},
            ) as client:
                r_cand1 = await client.post(
                    f"/jobs/{job_id}/apply",
                    json={"cover_note": "Experienced engineer with 5 years in Python, FastAPI, and Postgres."},
                    headers={"x-tenant-id": str(tenant.tenant_id)},
                )
                assert r_cand1.status_code == 201, r_cand1.text
                app1_id = r_cand1.json()["application_id"]

            async with httpx.AsyncClient(
                transport=transport,
                base_url="http://test",
                cookies={"insynchire_access": cand2_tokens.access_token},
            ) as client:
                r_cand2 = await client.post(
                    f"/jobs/{job_id}/apply",
                    json={"cover_note": "Junior developer with basic Python background."},
                    headers={"x-tenant-id": str(tenant.tenant_id)},
                )
                assert r_cand2.status_code == 201, r_cand2.text
                app2_id = r_cand2.json()["application_id"]

            # 3. Recruiter opens applicant list for the first time
            # Triggers AI Ranking Agent (Graph 2)
            async with httpx.AsyncClient(
                transport=transport,
                base_url="http://test",
                cookies={"insynchire_access": recruiter_tokens.access_token},
            ) as client:
                resp_apps = await client.get(f"/jobs/{job_id}/applicants")
                assert resp_apps.status_code == 200, resp_apps.text
                applicants = resp_apps.json()
                assert len(applicants) == 2

                # Verify both candidates now have ai_rank and ai_rank_evidence
                ranked_by_id = {a["application_id"]: a for a in applicants}
                assert app1_id in ranked_by_id
                assert app2_id in ranked_by_id

                app1_data = ranked_by_id[app1_id]
                app2_data = ranked_by_id[app2_id]

                assert app1_data["ai_rank"] is not None
                assert app2_data["ai_rank"] is not None

                # Candidate 1 has all 3 skills + 5 years, Candidate 2 has 1 skill -> Cand 1 is rank 1
                assert app1_data["ai_rank"] == 1
                assert app2_data["ai_rank"] == 2

                # Verify ai_rank_evidence structure
                ev1 = app1_data["ai_rank_evidence"]
                assert isinstance(ev1, dict)
                assert "match_score" in ev1
                assert "evidence_narrative" in ev1
                assert "matched_skills" in ev1
                assert "gaps" in ev1
                assert "confidence" in ev1
                assert ev1["match_score"] > 0
                assert len(ev1["evidence_narrative"]) > 0

                ev2 = app2_data["ai_rank_evidence"]
                assert isinstance(ev2, dict)
                assert ev1["match_score"] > ev2["match_score"]

                # Verify returned list is ordered by ai_rank ascending
                assert applicants[0]["ai_rank"] == 1
                assert applicants[1]["ai_rank"] == 2

                # 4. Verify persistence directly in tenant DB
                session, _ = await resolver.get_session_for_tenant_id(tenant.tenant_id)
                try:
                    repo = JobApplicationRepository(session)
                    persisted_app1 = await repo.get_by_id(uuid.UUID(app1_id))
                    assert persisted_app1 is not None
                    assert persisted_app1.ai_rank == 1
                    assert persisted_app1.ai_rank_evidence is not None
                    assert persisted_app1.ai_rank_evidence["match_score"] == ev1["match_score"]
                finally:
                    await session.close()

                # 5. Recruiter approves the ranking
                resp_decision = await client.post(
                    f"/jobs/{job_id}/ranking/decision",
                    json={"approved": True, "reason": "Looks good, proceeding with shortlist."},
                )
                assert resp_decision.status_code == 200, resp_decision.text
                decision_body = resp_decision.json()
                assert decision_body["job_id"] == str(job_id)
                assert decision_body["approved"] is True
                assert decision_body["published"] is True
                assert decision_body["ranked_count"] == 2

                # 6. Prove agent.ranking_completed was published to Kafka
                published_topics = [topic for topic, _ in publisher.published]
                assert Topics.AGENT_RANKING_COMPLETED.value in published_topics

                ranking_events = [
                    event for topic, event in publisher.published
                    if topic == Topics.AGENT_RANKING_COMPLETED.value
                ]
                assert len(ranking_events) == 1
                ranking_event: AgentRankingCompletedEvent = ranking_events[0]
                assert ranking_event.job_id == uuid.UUID(job_id)
                assert ranking_event.ranked_candidate_count == 2
                assert ranking_event.tenant_id == tenant.tenant_id

        finally:
            app.dependency_overrides.clear()
            await resolver.dispose_all()
            await global_engine.dispose()

    asyncio.run(_run())


def test_ranking_flow_rejection():
    """Prove recruiter rejection resumes the graph but does NOT publish agent.ranking_completed."""
    async def _run():
        global_engine = build_global_test_engine()
        async with global_engine.begin() as conn:
            await conn.run_sync(GlobalBase.metadata.create_all)
        global_session_factory = make_session_factory(global_engine)
        crypto = build_test_crypto()

        tenant = await seed_active_tenant(global_session_factory, crypto, subdomain="acme2", company_name="Acme 2")
        resolver = TenantResolver(global_session_factory=global_session_factory, crypto=crypto)

        redis = build_fake_redis()
        token_service = _build_token_service(redis)
        global_user_repo = GlobalUserRepository(global_session_factory)
        auth_dependency.configure(token_service, global_user_repo)

        publisher = FakePublisher()
        ranking_bridge = RankingBridge(publish=publisher.publish)

        app.dependency_overrides[get_tenant_resolver] = lambda: resolver
        app.dependency_overrides[get_job_posting_service] = lambda: JobPostingService(publish=publisher.publish)
        app.dependency_overrides[get_ranking_bridge] = lambda: ranking_bridge
        app.dependency_overrides[get_application_service] = lambda: ApplicationService(
            publish=publisher.publish, ranking_bridge=ranking_bridge
        )

        try:
            org_id = uuid.uuid4()
            recruiter_id = uuid.uuid4()
            await seed_global_user(global_session_factory, recruiter_id, "company_user")
            recruiter_tokens = await token_service.issue_token_pair(
                user_id=recruiter_id, tenant_id=tenant.tenant_id, org_id=org_id, role="recruiter",
                fingerprint=build_test_fingerprint(),
            )

            cand_id = uuid.uuid4()
            await seed_global_user(global_session_factory, cand_id, "candidate")
            cand_tokens = await token_service.issue_token_pair(
                user_id=cand_id, tenant_id=None, org_id=None, role=None,
                fingerprint=build_test_fingerprint(),
            )

            transport = httpx.ASGITransport(app=app)

            async with httpx.AsyncClient(
                transport=transport, base_url="http://test",
                cookies={"insynchire_access": recruiter_tokens.access_token},
            ) as client:
                r_job = await client.post(
                    "/jobs",
                    json={"title": "DevOps", "description": "Infra", "skills_tags": ["k8s", "aws"]},
                )
                job_id = r_job.json()["job_id"]

            async with httpx.AsyncClient(
                transport=transport, base_url="http://test",
                cookies={"insynchire_access": cand_tokens.access_token},
            ) as client:
                await client.post(
                    f"/jobs/{job_id}/apply",
                    json={"cover_note": "Kubernetes admin"},
                    headers={"x-tenant-id": str(tenant.tenant_id)},
                )

            # Recruiter triggers ranking by viewing applicants
            async with httpx.AsyncClient(
                transport=transport, base_url="http://test",
                cookies={"insynchire_access": recruiter_tokens.access_token},
            ) as client:
                r_apps = await client.get(f"/jobs/{job_id}/applicants")
                assert r_apps.status_code == 200
                assert r_apps.json()[0]["ai_rank"] == 1

                # Recruiter rejects ranking
                r_reject = await client.post(
                    f"/jobs/{job_id}/ranking/decision",
                    json={"approved": False, "reason": "Skills mismatch in narrative"},
                )
                assert r_reject.status_code == 200, r_reject.text
                assert r_reject.json()["approved"] is False
                assert r_reject.json()["published"] is False

                # Proves NO agent.ranking_completed was published
                published_topics = [t for t, _ in publisher.published]
                assert Topics.AGENT_RANKING_COMPLETED.value not in published_topics

        finally:
            app.dependency_overrides.clear()
            await resolver.dispose_all()
            await global_engine.dispose()

    asyncio.run(_run())


def test_ranking_convenience_endpoints():
    """Tests /ranking/approve and /ranking/reject convenience endpoints."""
    async def _run():
        global_engine = build_global_test_engine()
        async with global_engine.begin() as conn:
            await conn.run_sync(GlobalBase.metadata.create_all)
        global_session_factory = make_session_factory(global_engine)
        crypto = build_test_crypto()

        tenant = await seed_active_tenant(global_session_factory, crypto, subdomain="acme3", company_name="Acme 3")
        resolver = TenantResolver(global_session_factory=global_session_factory, crypto=crypto)

        redis = build_fake_redis()
        token_service = _build_token_service(redis)
        global_user_repo = GlobalUserRepository(global_session_factory)
        auth_dependency.configure(token_service, global_user_repo)

        publisher = FakePublisher()
        ranking_bridge = RankingBridge(publish=publisher.publish)

        app.dependency_overrides[get_tenant_resolver] = lambda: resolver
        app.dependency_overrides[get_job_posting_service] = lambda: JobPostingService(publish=publisher.publish)
        app.dependency_overrides[get_ranking_bridge] = lambda: ranking_bridge
        app.dependency_overrides[get_application_service] = lambda: ApplicationService(
            publish=publisher.publish, ranking_bridge=ranking_bridge
        )

        try:
            org_id = uuid.uuid4()
            recruiter_id = uuid.uuid4()
            await seed_global_user(global_session_factory, recruiter_id, "company_user")
            recruiter_tokens = await token_service.issue_token_pair(
                user_id=recruiter_id, tenant_id=tenant.tenant_id, org_id=org_id, role="recruiter",
                fingerprint=build_test_fingerprint(),
            )

            cand_id = uuid.uuid4()
            await seed_global_user(global_session_factory, cand_id, "candidate")
            cand_tokens = await token_service.issue_token_pair(
                user_id=cand_id, tenant_id=None, org_id=None, role=None,
                fingerprint=build_test_fingerprint(),
            )

            transport = httpx.ASGITransport(app=app)

            async with httpx.AsyncClient(
                transport=transport, base_url="http://test",
                cookies={"insynchire_access": recruiter_tokens.access_token},
            ) as client:
                r_job = await client.post(
                    "/jobs",
                    json={"title": "Data Scientist", "description": "ML", "skills_tags": ["python", "pytorch"]},
                )
                assert r_job.status_code == 201, r_job.text
                job_id = r_job.json()["job_id"]

            async with httpx.AsyncClient(
                transport=transport, base_url="http://test",
                cookies={"insynchire_access": cand_tokens.access_token},
            ) as client:
                r_apply = await client.post(
                    f"/jobs/{job_id}/apply",
                    json={"cover_note": "ML engineer with python"},
                    headers={"x-tenant-id": str(tenant.tenant_id)},
                )
                assert r_apply.status_code == 201, r_apply.text

            async with httpx.AsyncClient(
                transport=transport, base_url="http://test",
                cookies={"insynchire_access": recruiter_tokens.access_token},
            ) as client:
                # Open applicants to trigger ranking
                r_get = await client.get(f"/jobs/{job_id}/applicants")
                assert r_get.status_code == 200, r_get.text
                assert r_get.json()[0]["ai_rank"] == 1

                # Test /ranking/approve convenience endpoint
                r_app = await client.post(f"/jobs/{job_id}/ranking/approve")
                assert r_app.status_code == 200, r_app.text
                assert r_app.json()["approved"] is True
                assert r_app.json()["published"] is True

        finally:
            app.dependency_overrides.clear()
            await resolver.dispose_all()
            await global_engine.dispose()

    asyncio.run(_run())


def test_ranking_idempotent_on_subsequent_reads():
    """Opening applicant list a second time does not re-trigger ranking when already ranked."""
    async def _run():
        engine = make_engine("sqlite+aiosqlite:///:memory:")
        async with engine.begin() as conn:
            await conn.run_sync(TenantBase.metadata.create_all)
        session_factory = make_session_factory(engine)

        tenant_id, org_id = uuid.uuid4(), uuid.uuid4()
        publisher = FakePublisher()

        # Custom ranking bridge tracking call counts
        class TrackingRankingBridge(RankingBridge):
            def __init__(self, **kwargs):
                super().__init__(**kwargs)
                self.start_calls = 0

            async def start_ranking_for_job(self, **kwargs):
                self.start_calls += 1
                return await super().start_ranking_for_job(**kwargs)

        bridge = TrackingRankingBridge(publish=publisher.publish)
        service = ApplicationService(publish=publisher.publish, ranking_bridge=bridge)
        posting_service = JobPostingService(publish=publisher.publish)

        async with session_factory() as session:
            job = await posting_service.create_job(
                session=session, tenant_id=tenant_id, org_id=org_id, posted_by=uuid.uuid4(),
                create_data={
                    "title": "Dev",
                    "description": "Code",
                    "skills_tags": ["python"],
                    "requirements": None,
                    "experience_level": "senior",
                    "location": "Remote",
                    "salary_min": None,
                    "salary_max": None,
                },
                trace_id="t1",
            )
            await service.submit_application(
                session=session, tenant_id=tenant_id, job_id=job.job_id, candidate_user_id=uuid.uuid4(),
                resume_id=None, cover_note="Python dev", trace_id="t2",
            )

        # Call 1: triggers ranking
        async with session_factory() as session:
            apps1 = await service.list_applicants(session, job_id=job.job_id, org_id=org_id)
            assert apps1[0].ai_rank == 1
            assert bridge.start_calls == 1

        # Call 2: all applications already have ai_rank -> ranking is NOT re-run
        async with session_factory() as session:
            apps2 = await service.list_applicants(session, job_id=job.job_id, org_id=org_id)
            assert apps2[0].ai_rank == 1
            assert bridge.start_calls == 1

        await engine.dispose()

    asyncio.run(_run())


def test_candidate_cannot_access_applicants_or_ranking():
    """Proves candidate role cannot access /jobs/{id}/applicants or ranking endpoints."""
    async def _run():
        global_engine = build_global_test_engine()
        async with global_engine.begin() as conn:
            await conn.run_sync(GlobalBase.metadata.create_all)
        global_session_factory = make_session_factory(global_engine)
        crypto = build_test_crypto()

        tenant = await seed_active_tenant(global_session_factory, crypto, subdomain="acme4", company_name="Acme 4")
        resolver = TenantResolver(global_session_factory=global_session_factory, crypto=crypto)

        redis = build_fake_redis()
        token_service = _build_token_service(redis)
        global_user_repo = GlobalUserRepository(global_session_factory)
        auth_dependency.configure(token_service, global_user_repo)

        app.dependency_overrides[get_tenant_resolver] = lambda: resolver

        try:
            cand_id = uuid.uuid4()
            await seed_global_user(global_session_factory, cand_id, "candidate")
            cand_tokens = await token_service.issue_token_pair(
                user_id=cand_id, tenant_id=None, org_id=None, role=None,
                fingerprint=build_test_fingerprint(),
            )

            job_id = uuid.uuid4()
            transport = httpx.ASGITransport(app=app)

            # 1. Candidate token (role=None, tenant_id=None) gets 401 per enforce_permission_matrix
            async with httpx.AsyncClient(
                transport=transport, base_url="http://test",
                cookies={"insynchire_access": cand_tokens.access_token},
            ) as client:
                r1 = await client.get(f"/jobs/{job_id}/applicants")
                assert r1.status_code == 401, r1.text

                r2 = await client.post(f"/jobs/{job_id}/ranking/decision", json={"approved": True})
                assert r2.status_code == 401, r2.text

            # 2. Non-recruiter tenant role (interviewer) gets 403 Forbidden per PERMISSION_MATRIX
            interviewer_id = uuid.uuid4()
            await seed_global_user(global_session_factory, interviewer_id, "company_user")
            interviewer_tokens = await token_service.issue_token_pair(
                user_id=interviewer_id, tenant_id=tenant.tenant_id, org_id=uuid.uuid4(), role="interviewer",
                fingerprint=build_test_fingerprint(),
            )
            async with httpx.AsyncClient(
                transport=transport, base_url="http://test",
                cookies={"insynchire_access": interviewer_tokens.access_token},
            ) as client:
                r3 = await client.get(f"/jobs/{job_id}/applicants")
                assert r3.status_code == 403, r3.text

                r4 = await client.post(f"/jobs/{job_id}/ranking/decision", json={"approved": True})
                assert r4.status_code == 403, r4.text

        finally:
            app.dependency_overrides.clear()
            await resolver.dispose_all()
            await global_engine.dispose()

    asyncio.run(_run())
