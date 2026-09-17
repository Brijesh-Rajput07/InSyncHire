# LOCATION: services/interview_service/interview_service/repositories/chat_message_repository.py

from __future__ import annotations

import uuid
from datetime import datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models import ChatMessage


class ChatMessageRepository:
    """Repository for `chat_messages` (tenant DB, migration `0007_chat_messages`, FIX-M9).
    Persists live interview text messages and provides chronological retrieval for replay/transcripts."""

    def __init__(self, session: AsyncSession):
        self._session = session

    async def create(
        self,
        *,
        tenant_id: uuid.UUID,
        session_id: uuid.UUID,
        from_user_id: uuid.UUID,
        from_role: str,
        body: str,
        sent_at: datetime | None = None,
    ) -> ChatMessage:
        msg = ChatMessage(
            message_id=uuid.uuid4(),
            tenant_id=tenant_id,
            session_id=session_id,
            from_user_id=from_user_id,
            from_role=from_role,
            body=body,
        )
        if sent_at is not None:
            msg.sent_at = sent_at
        self._session.add(msg)
        await self._session.flush()
        return msg

    async def list_for_session(self, session_id: uuid.UUID) -> list[ChatMessage]:
        result = await self._session.execute(
            select(ChatMessage)
            .where(ChatMessage.session_id == session_id)
            .order_by(ChatMessage.sent_at.asc())
        )
        return list(result.scalars().all())

    async def get_by_id(self, message_id: uuid.UUID) -> ChatMessage | None:
        result = await self._session.execute(
            select(ChatMessage).where(ChatMessage.message_id == message_id)
        )
        return result.scalar_one_or_none()
