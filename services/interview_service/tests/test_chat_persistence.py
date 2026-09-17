# LOCATION: services/interview_service/tests/test_chat_persistence.py

"""
FIX-M9 integration tests -- tests for `chat_messages` persistence
(tenant DB, migration `0007_chat_messages`).

Proves:
  1. Real chat messages sent over the WebSocket gateway are persisted to `chat_messages`.
  2. Persisted messages survive participant reconnects and are returned in chronological order.
  3. Observers cannot send chat messages.
  4. `fetch_session_transcript_tool` takes real fetched chat rows and produces an ordered,
     properly formatted transcript with `available=True`.
  5. `fetch_session_transcript_tool` returns `available=False` when no messages exist.
"""

from __future__ import annotations

import asyncio
import uuid
from datetime import datetime, timezone

import pytest
from sqlalchemy import select

from shared.db import make_session_factory
from interview_service.broadcaster import InProcessBroadcaster
from interview_service.connection_manager import Connection, SessionConnectionRegistry
from interview_service.crypto import GuardrailLogCrypto
from interview_service.models import ChatMessage, GlobalBase
from interview_service.repositories import ChatMessageRepository
from interview_service.tenant_db import TenantResolver
from interview_service.ws_gateway import _handle_chat, OBSERVER_ROLE, CANDIDATE_ROLE
from agent_service.tools import ChatMessageRecord, fetch_session_transcript

from .conftest import (
    build_global_test_engine,
    build_test_crypto,
    seed_active_tenant,
)


class MockWebSocket:
    def __init__(self):
        self.sent_messages: list[dict] = []

    async def send_json(self, data: dict):
        self.sent_messages.append(data)


async def _setup_test_env():
    crypto = build_test_crypto()
    global_engine = build_global_test_engine()
    global_factory = make_session_factory(global_engine)

    async with global_engine.begin() as conn:
        await conn.run_sync(GlobalBase.metadata.create_all)

    tenant = await seed_active_tenant(global_factory, crypto, subdomain=f"chat-{uuid.uuid4().hex[:8]}")
    tenant_resolver = TenantResolver(global_session_factory=global_factory, crypto=crypto)
    return tenant, tenant_resolver


def test_chat_message_repository_crud():
    """Direct repository test proving create, list_for_session ordering, and get_by_id."""
    async def _run():
        tenant, resolver = await _setup_test_env()
        session_id = uuid.uuid4()
        user1 = uuid.uuid4()
        user2 = uuid.uuid4()

        db_session, _ = await resolver.get_session_for_tenant_id(tenant.tenant_id)
        async with db_session:
            repo = ChatMessageRepository(db_session)

            m1 = await repo.create(
                tenant_id=tenant.tenant_id,
                session_id=session_id,
                from_user_id=user1,
                from_role="interviewer",
                body="Welcome to the interview!",
            )
            m2 = await repo.create(
                tenant_id=tenant.tenant_id,
                session_id=session_id,
                from_user_id=user2,
                from_role="candidate",
                body="Thank you, glad to be here.",
            )
            await db_session.commit()

            fetched_m1 = await repo.get_by_id(m1.message_id)
            assert fetched_m1 is not None
            assert fetched_m1.body == "Welcome to the interview!"
            assert fetched_m1.from_role == "interviewer"

            messages = await repo.list_for_session(session_id)
            assert len(messages) == 2
            assert messages[0].body == "Welcome to the interview!"
            assert messages[1].body == "Thank you, glad to be here."
            assert messages[0].sent_at <= messages[1].sent_at

    asyncio.run(_run())


def test_chat_persisted_via_ws_gateway_and_survives_reconnect():
    """Proves:
    1. _handle_chat writes to the real tenant DB.
    2. Broadcast relays to other participants.
    3. Observer chat messages are rejected.
    4. Messages survive a client reconnect and are retrieved in order."""
    async def _run():
        tenant, resolver = await _setup_test_env()
        registry = SessionConnectionRegistry()
        broadcaster = InProcessBroadcaster(registry)

        session_id = uuid.uuid4()
        interviewer_id = uuid.uuid4()
        candidate_id = uuid.uuid4()
        observer_id = uuid.uuid4()

        ws_interviewer = MockWebSocket()
        ws_candidate = MockWebSocket()
        ws_observer = MockWebSocket()

        conn_interviewer = Connection(websocket=ws_interviewer, user_id=interviewer_id, role_in_session="interviewer")
        conn_candidate = Connection(websocket=ws_candidate, user_id=candidate_id, role_in_session="candidate")
        conn_observer = Connection(websocket=ws_observer, user_id=observer_id, role_in_session=OBSERVER_ROLE)

        registry.add(session_id, conn_interviewer)
        registry.add(session_id, conn_candidate)
        registry.add(session_id, conn_observer)

        # 1. Observer attempts to send a chat message -> rejected with error
        await _handle_chat(
            {"body": "I shouldn't be speaking"},
            session_id=session_id,
            tenant_id=tenant.tenant_id,
            role_in_session=OBSERVER_ROLE,
            connection=conn_observer,
            broadcaster=broadcaster,
            tenant_resolver=resolver,
        )
        assert len(ws_observer.sent_messages) == 1
        assert ws_observer.sent_messages[0]["type"] == "error"
        assert "Observers cannot send chat" in ws_observer.sent_messages[0]["detail"]

        # 2. Interviewer sends chat -> persisted and broadcast to candidate & observer
        await _handle_chat(
            {"body": "Hello candidate, let's begin."},
            session_id=session_id,
            tenant_id=tenant.tenant_id,
            role_in_session="interviewer",
            connection=conn_interviewer,
            broadcaster=broadcaster,
            tenant_resolver=resolver,
        )
        assert len(ws_candidate.sent_messages) == 1
        assert ws_candidate.sent_messages[0]["type"] == "chat"
        assert ws_candidate.sent_messages[0]["body"] == "Hello candidate, let's begin."

        # 3. Candidate replies -> persisted and broadcast
        await _handle_chat(
            {"body": "Understood! Starting on problem 1."},
            session_id=session_id,
            tenant_id=tenant.tenant_id,
            role_in_session="candidate",
            connection=conn_candidate,
            broadcaster=broadcaster,
            tenant_resolver=resolver,
        )

        # 4. Simulate complete disconnect / reconnect:
        # All connections drop
        registry.remove(session_id, conn_interviewer)
        registry.remove(session_id, conn_candidate)
        registry.remove(session_id, conn_observer)

        # Reconnected client fetches chat history from tenant DB
        db_session, _ = await resolver.get_session_for_tenant_id(tenant.tenant_id)
        async with db_session:
            repo = ChatMessageRepository(db_session)
            history = await repo.list_for_session(session_id)
            assert len(history) == 2
            assert history[0].from_role == "interviewer"
            assert history[0].body == "Hello candidate, let's begin."
            assert history[1].from_role == "candidate"
            assert history[1].body == "Understood! Starting on problem 1."
            assert history[0].sent_at <= history[1].sent_at

    asyncio.run(_run())


def test_fetch_session_transcript_tool_with_real_fetched_rows():
    """Proves fetch_session_transcript formats real DB-fetched ChatMessage rows
    into a structured TranscriptFetchResult with available=True."""
    async def _run():
        tenant, resolver = await _setup_test_env()
        session_id = uuid.uuid4()

        db_session, _ = await resolver.get_session_for_tenant_id(tenant.tenant_id)
        async with db_session:
            repo = ChatMessageRepository(db_session)
            await repo.create(
                tenant_id=tenant.tenant_id,
                session_id=session_id,
                from_user_id=uuid.uuid4(),
                from_role="interviewer",
                body="Can you optimize the space complexity?",
            )
            await repo.create(
                tenant_id=tenant.tenant_id,
                session_id=session_id,
                from_user_id=uuid.uuid4(),
                from_role="candidate",
                body="Yes, by using two pointers instead of an extra array.",
            )
            await db_session.commit()

            messages = await repo.list_for_session(session_id)

        # Formatter produces correct output from real fetched rows
        result = fetch_session_transcript(session_id=session_id, messages=messages)
        assert result.available is True
        assert result.message_count == 2
        assert result.gap_reason is None
        assert "[INTERVIEWER]" in result.transcript_text
        assert "Can you optimize the space complexity?" in result.transcript_text
        assert "[CANDIDATE]" in result.transcript_text
        assert "two pointers" in result.transcript_text

        # Calling with ChatMessageRecord objects also works
        records = [
            ChatMessageRecord(from_role="interviewer", body="Q1"),
            ChatMessageRecord(from_role="candidate", body="A1"),
        ]
        record_result = fetch_session_transcript(session_id=session_id, messages=records)
        assert record_result.available is True
        assert record_result.message_count == 2
        assert "[INTERVIEWER]: Q1" in record_result.transcript_text
        assert "[CANDIDATE]: A1" in record_result.transcript_text

        # Calling with empty messages returns available=False
        empty_result = fetch_session_transcript(session_id=session_id, messages=[])
        assert empty_result.available is False
        assert empty_result.message_count == 0

        # Calling with no messages (None) returns available=False with the documented gap reason
        none_result = fetch_session_transcript(session_id=session_id)
        assert none_result.available is False
        assert none_result.message_count == 0
        assert none_result.gap_reason is not None

    asyncio.run(_run())
