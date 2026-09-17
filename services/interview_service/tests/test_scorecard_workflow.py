# LOCATION: services/interview_service/tests/test_scorecard_workflow.py

"""
Comprehensive test suite for Phase 16 (M11 Part 2: Scorecard approval workflow + PDF export):
1. ScorecardRepository & ScorecardApprovalRepository CRUD
2. PDF generator produces valid, compliant PDF-1.4 bytes
3. HTTP routes: GET /scorecards/{id}, GET /scorecards/{id}/pdf, POST /scorecards/{id}/approve, GET /interviews/{id}/scorecard
4. Full end-to-end lifecycle: session -> end_session -> report_synthesis -> human approval -> scorecard.generated published -> PDF export returns 200 with valid PDF bytes.
"""

from __future__ import annotations

import asyncio
import json
import socket
import threading
import time
import uuid
from datetime import datetime, timedelta, timezone

import httpx
import pytest
import uvicorn
import websockets
from auth_tokens import TokenService, generate_rsa_keypair_pem
from cryptography.fernet import Fernet
from insynchire_events.topics import Topics
from insynchire_events.schemas import ScorecardGeneratedEvent
from interview_service import auth_dependency
from interview_service.agent_bridge import AgentBridge
from interview_service.broadcaster import InProcessBroadcaster
from interview_service.connection_manager import SessionConnectionRegistry
from interview_service.dependencies import (
    get_agent_bridge,
    get_publish,
    get_scheduling_service,
    get_tenant_resolver,
    get_ws_broadcaster,
    get_ws_connect_token_service,
    get_ws_registry,
)
from interview_service.main import app
from interview_service.models import GlobalBase, Scorecard, ScorecardApproval
from interview_service.pdf_generator import render_scorecard_pdf
from interview_service.repositories import (
    GlobalUserRepository,
    InterviewSessionRepository,
    ScorecardApprovalRepository,
    ScorecardRepository,
)
from interview_service.services import SchedulingService
from interview_service.tenant_db import TenantResolver
from shared.db import make_engine, make_session_factory

from .conftest import (
    build_fake_redis,
    build_global_test_engine,
    build_test_crypto,
    build_test_fingerprint,
    build_test_room_token_crypto,
    build_test_ws_token_service,
    create_temp_global_sqlite_dsn,
    seed_active_tenant,
    seed_global_user,
)


class FakePublisher:
    def __init__(self):
        self.published = []

    async def publish(self, topic, event):
        self.published.append((topic, event))


def _future_time():
    return datetime.now(timezone.utc) + timedelta(days=2)


def _free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def _build_token_service(redis) -> TokenService:
    private_pem, public_pem = generate_rsa_keypair_pem()
    return TokenService(
        private_key_pem=private_pem,
        public_key_pem=public_pem,
        fernet_key=Fernet.generate_key().decode(),
        redis=redis,
    )


# ── 1. Repository Tests ───────────────────────────────────────────────
def test_scorecard_repository_crud():
    async def _run():
        global_engine = build_global_test_engine()
        async with global_engine.begin() as conn:
            await conn.run_sync(GlobalBase.metadata.create_all)
        session_factory = make_session_factory(global_engine)
        crypto = build_test_crypto()
        tenant = await seed_active_tenant(session_factory, crypto)

        resolver = TenantResolver(global_session_factory=session_factory, crypto=crypto)
        try:
            db_session, _ = await resolver.get_session_for_tenant_id(tenant.tenant_id)
            async with db_session:
                repo = ScorecardRepository(db_session)
                approval_repo = ScorecardApprovalRepository(db_session)

                session_id = uuid.uuid4()
                candidate_id = uuid.uuid4()

                card = await repo.create(
                    tenant_id=tenant.tenant_id,
                    session_id=session_id,
                    candidate_user_id=candidate_id,
                    overall_recommendation="STRONG_YES",
                    overall_summary="Candidate performed exceptionally well.",
                    recommendation_rationale="Solid architecture and problem solving.",
                    dimensions={
                        "problem_solving": {"score": 5, "narrative": "Optimal DP solution."},
                        "code_quality": {"score": 4, "narrative": "Clean style."},
                    },
                    integrity_summary={"signals_count": 0},
                    evidence_citations=["session-1"],
                    is_final=False,
                )
                await db_session.commit()

                # Get by ID
                fetched = await repo.get_by_id(card.scorecard_id)
                assert fetched is not None
                assert fetched.overall_recommendation == "STRONG_YES"
                assert fetched.is_final is False
                assert fetched.dimensions["problem_solving"]["score"] == 5

                # Get by session ID
                by_session = await repo.get_by_session_id(session_id)
                assert by_session is not None
                assert by_session.scorecard_id == card.scorecard_id

                # Mark final
                finalized = await repo.mark_final(card.scorecard_id)
                assert finalized is not None
                assert finalized.is_final is True

                # Record approval
                interviewer_id = uuid.uuid4()
                approval = await approval_repo.create(
                    tenant_id=tenant.tenant_id,
                    scorecard_id=card.scorecard_id,
                    approved_by_user_id=interviewer_id,
                    decision="APPROVED",
                    notes="Approved with distinction",
                )
                await db_session.commit()

                approvals = await approval_repo.list_for_scorecard(card.scorecard_id)
                assert len(approvals) == 1
                assert approvals[0].decision == "APPROVED"
                assert approvals[0].approved_by_user_id == interviewer_id
        finally:
            await resolver.dispose_all()
            await global_engine.dispose()

    asyncio.run(_run())


# ── 2. PDF Generator Unit Test ────────────────────────────────────────
def test_render_scorecard_pdf_structure():
    card = Scorecard(
        scorecard_id=uuid.uuid4(),
        tenant_id=uuid.uuid4(),
        session_id=uuid.uuid4(),
        candidate_user_id=uuid.uuid4(),
        overall_recommendation="YES",
        overall_summary="Strong fundamentals and clear communication.",
        recommendation_rationale="Passed all unit tests and handled follow-up complexity well.",
        dimensions={
            "algorithms": {"score": 4, "narrative": "Quickly identified O(N) approach."},
            "system_design": {"score": 4, "narrative": "Understood trade-offs."},
        },
        integrity_summary={"signals_count": 0},
        evidence_citations=["Session history transcript"],
        is_final=True,
        created_at=datetime.now(timezone.utc),
    )

    pdf_bytes = render_scorecard_pdf(card)
    assert isinstance(pdf_bytes, bytes)
    assert pdf_bytes.startswith(b"%PDF-1.4")
    assert b"%%EOF\n" in pdf_bytes
    assert b"INSYNCHIRE INTERVIEW SCORECARD" in pdf_bytes
    assert b"OVERALL RECOMMENDATION: YES" in pdf_bytes
    assert b"Status: FINAL" in pdf_bytes
    assert len(pdf_bytes) > 500



# ── 3. HTTP Routes Test ───────────────────────────────────────────────
def test_scorecard_http_routes():
    async def _run():
        global_engine = build_global_test_engine()
        async with global_engine.begin() as conn:
            await conn.run_sync(GlobalBase.metadata.create_all)
        session_factory = make_session_factory(global_engine)
        crypto = build_test_crypto()
        tenant = await seed_active_tenant(session_factory, crypto)
        resolver = TenantResolver(global_session_factory=session_factory, crypto=crypto)

        redis = build_fake_redis()
        token_service = _build_token_service(redis)
        auth_dependency.configure(token_service, GlobalUserRepository(session_factory))

        interviewer_id = uuid.uuid4()
        org_id = uuid.uuid4()
        await seed_global_user(session_factory, interviewer_id, "company_user")
        interviewer_tokens = await token_service.issue_token_pair(
            user_id=interviewer_id,
            tenant_id=tenant.tenant_id,
            org_id=org_id,
            role="interviewer",
            fingerprint=build_test_fingerprint(),
        )


        publisher = FakePublisher()
        app.dependency_overrides[get_tenant_resolver] = lambda: resolver
        app.dependency_overrides[get_publish] = lambda: publisher.publish

        transport = httpx.ASGITransport(app=app)
        try:
            # Seed a scorecard directly in DB
            db_session, _ = await resolver.get_session_for_tenant_id(tenant.tenant_id)
            session_id = uuid.uuid4()
            candidate_id = uuid.uuid4()
            async with db_session:
                repo = ScorecardRepository(db_session)
                card = await repo.create(
                    tenant_id=tenant.tenant_id,
                    session_id=session_id,
                    candidate_user_id=candidate_id,
                    overall_recommendation="YES",
                    overall_summary="Great performance.",
                    recommendation_rationale="Passed all criteria.",
                    dimensions={"coding": {"score": 4, "narrative": "Clean code."}},
                    integrity_summary={"signals_count": 0},
                    evidence_citations=[],
                    is_final=False,
                )
                await db_session.commit()
                scorecard_id = card.scorecard_id

            async with httpx.AsyncClient(
                transport=transport,
                base_url="http://test",
                cookies={"insynchire_access": interviewer_tokens.access_token},
            ) as client:
                # 1. GET /scorecards/{id}
                r_get = await client.get(f"/scorecards/{scorecard_id}")
                assert r_get.status_code == 200
                data = r_get.json()
                assert data["scorecard_id"] == str(scorecard_id)
                assert data["overall_recommendation"] == "YES"
                assert data["is_final"] is False

                # 2. GET /interviews/{session_id}/scorecard
                r_session = await client.get(f"/interviews/{session_id}/scorecard")
                assert r_session.status_code == 200
                assert r_session.json()["scorecard_id"] == str(scorecard_id)

                # 3. POST /scorecards/{id}/approve
                r_approve = await client.post(f"/scorecards/{scorecard_id}/approve")
                assert r_approve.status_code == 200
                assert r_approve.json()["is_final"] is True

                # Verify event published
                topics = [t for t, _ in publisher.published]
                assert Topics.SCORECARD_GENERATED.value in topics
                published_event = next(ev for t, ev in publisher.published if t == Topics.SCORECARD_GENERATED.value)
                assert isinstance(published_event, ScorecardGeneratedEvent)
                assert published_event.scorecard_id == scorecard_id
                assert published_event.is_final is True

                # 4. GET /scorecards/{id}/pdf
                r_pdf = await client.get(f"/scorecards/{scorecard_id}/pdf")
                assert r_pdf.status_code == 200
                assert r_pdf.headers["content-type"] == "application/pdf"
                assert r_pdf.content.startswith(b"%PDF-1.4")
                assert b"%%EOF\n" in r_pdf.content

        finally:
            app.dependency_overrides.clear()
            await resolver.dispose_all()
            await global_engine.dispose()

    asyncio.run(_run())


# ── 4. End-to-End WebSocket -> End Session -> Approval -> PDF Flow ───
def test_end_to_end_session_scorecard_pdf_flow():
    async def _run():
        interviewer_id = uuid.uuid4()
        candidate_id = uuid.uuid4()

        global_dsn = await create_temp_global_sqlite_dsn()
        crypto = build_test_crypto()
        room_crypto = build_test_room_token_crypto()
        ws_token_service = build_test_ws_token_service(room_crypto)

        setup_engine = make_engine(global_dsn)
        setup_session_factory = make_session_factory(setup_engine)
        tenant = await seed_active_tenant(setup_session_factory, crypto, subdomain="acme-e2e")
        resolver_setup = TenantResolver(global_session_factory=setup_session_factory, crypto=crypto)

        ws_publisher = FakePublisher()
        scheduling_service_setup = SchedulingService(publish=ws_publisher.publish, room_token_crypto=room_crypto)

        db_session, _ = await resolver_setup.get_session_for_tenant_id(tenant.tenant_id)
        interview = await scheduling_service_setup.schedule_interview(
            session=db_session,
            tenant_id=tenant.tenant_id,
            scheduled_by=uuid.uuid4(),
            job_id=uuid.uuid4(),
            application_id=uuid.uuid4(),
            candidate_user_id=candidate_id,
            interviewer_ids=[interviewer_id],
            observer_ids=[],
            scheduled_at=_future_time(),
            trace_id="t-e2e",
        )

        redis = build_fake_redis()
        token_service = _build_token_service(redis)
        auth_dependency.configure(token_service, GlobalUserRepository(setup_session_factory))
        await seed_global_user(setup_session_factory, interviewer_id, "company_user")
        org_id = uuid.uuid4()
        interviewer_access_tokens = await token_service.issue_token_pair(
            user_id=interviewer_id,
            tenant_id=tenant.tenant_id,
            org_id=org_id,
            role="interviewer",
            fingerprint=build_test_fingerprint(),
        )


        server_engine = make_engine(global_dsn)
        server_session_factory = make_session_factory(server_engine)
        resolver_server = TenantResolver(global_session_factory=server_session_factory, crypto=crypto)

        registry = SessionConnectionRegistry()
        broadcaster = InProcessBroadcaster(registry)
        agent_bridge = AgentBridge(
            tenant_resolver=resolver_server,
            publish=ws_publisher.publish,
        )

        app.dependency_overrides[get_tenant_resolver] = lambda: resolver_server
        app.dependency_overrides[get_scheduling_service] = lambda: SchedulingService(publish=ws_publisher.publish, room_token_crypto=room_crypto)
        app.dependency_overrides[get_ws_registry] = lambda: registry
        app.dependency_overrides[get_ws_broadcaster] = lambda: broadcaster
        app.dependency_overrides[get_ws_connect_token_service] = lambda: ws_token_service
        app.dependency_overrides[get_publish] = lambda: ws_publisher.publish
        app.dependency_overrides[get_agent_bridge] = lambda: agent_bridge

        port = _free_port()
        config = uvicorn.Config(app, host="127.0.0.1", port=port, log_level="warning", lifespan="off")
        server = uvicorn.Server(config)
        thread = threading.Thread(target=server.run, daemon=True)
        thread.start()

        for _ in range(200):
            if server.started:
                break
            time.sleep(0.02)
        else:
            raise RuntimeError("uvicorn test server did not start in time")

        session_id = interview.session_id
        interviewer_ws_token = ws_token_service.issue(
            tenant_id=tenant.tenant_id, session_id=session_id, user_id=interviewer_id, role_in_session="interviewer",
        )
        ws_url = f"ws://127.0.0.1:{port}/ws/interviews/{session_id}?token={interviewer_ws_token}"

        try:
            async with websockets.connect(ws_url) as ws:
                start_msg = json.loads(await ws.recv())
                assert start_msg["type"] == "session_started"

                # 1. Interviewer ends the session
                await ws.send(json.dumps({"type": "end_session"}))

                # Receives session_completed broadcast
                completed_msg = json.loads(await ws.recv())
                assert completed_msg["type"] == "session_completed"

                # Next: Report synthesis completes and sends human_approval_required for SCORECARD
                approval_req_msg = json.loads(await ws.recv())
                assert approval_req_msg["type"] == "agent_event"
                assert approval_req_msg["event_type"] == "human_approval_required"
                assert approval_req_msg["payload"]["approval_type"] == "SCORECARD"
                scorecard_payload = approval_req_msg["payload"]["scorecard"]
                assert scorecard_payload is not None
                assert "overall_recommendation" in scorecard_payload

                # 2. Interviewer approves the scorecard via WebSocket human_decision
                await ws.send(json.dumps({
                    "type": "human_decision",
                    "decision": "APPROVED",
                    "approval_type": "SCORECARD",
                    "notes": "Excellent candidate, approved.",
                }))

                # Receives scorecard_approved event
                approved_event_msg = json.loads(await ws.recv())
                assert approved_event_msg["type"] == "agent_event"
                assert approved_event_msg["event_type"] == "scorecard_approved"
                scorecard_id = uuid.UUID(approved_event_msg["payload"]["scorecard_id"])

            # 3. Check DB persistence
            db_check, _ = await resolver_setup.get_session_for_tenant_id(tenant.tenant_id)
            async with db_check:
                card = await ScorecardRepository(db_check).get_by_id(scorecard_id)
                assert card is not None
                assert card.is_final is True
                assert card.session_id == session_id

                approvals = await ScorecardApprovalRepository(db_check).list_for_scorecard(scorecard_id)
                assert len(approvals) == 1
                assert approvals[0].decision == "APPROVED"
                assert approvals[0].approved_by_user_id == interviewer_id

            # 4. Check Kafka publication of scorecard.generated
            topics = [t for t, _ in ws_publisher.published]
            assert Topics.INTERVIEW_COMPLETED.value in topics
            assert Topics.SCORECARD_GENERATED.value in topics

            gen_event = next(ev for t, ev in ws_publisher.published if t == Topics.SCORECARD_GENERATED.value)
            assert isinstance(gen_event, ScorecardGeneratedEvent)
            assert gen_event.scorecard_id == scorecard_id
            assert gen_event.session_id == session_id
            assert gen_event.is_final is True

            # 5. Export PDF over HTTP
            async with httpx.AsyncClient(
                base_url=f"http://127.0.0.1:{port}",
                cookies={"insynchire_access": interviewer_access_tokens.access_token},
            ) as http_client:
                r_pdf = await http_client.get(f"/scorecards/{scorecard_id}/pdf")
                assert r_pdf.status_code == 200
                assert r_pdf.headers["content-type"] == "application/pdf"
                assert r_pdf.content.startswith(b"%PDF-1.4")
                assert b"%%EOF\n" in r_pdf.content
                assert b"INSYNCHIRE INTERVIEW SCORECARD" in r_pdf.content

        finally:
            app.dependency_overrides.clear()
            server.should_exit = True
            await asyncio.to_thread(thread.join, 5)
            await resolver_server.dispose_all()
            await resolver_setup.dispose_all()
            await server_engine.dispose()
            await setup_engine.dispose()

    asyncio.run(_run())
