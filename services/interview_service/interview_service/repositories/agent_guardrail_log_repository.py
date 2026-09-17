# LOCATION: services/interview_service/interview_service/repositories/agent_guardrail_log_repository.py

from __future__ import annotations

import uuid
from datetime import datetime

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..crypto import GuardrailLogCrypto
from ..models import AgentGuardrailLog


class AgentGuardrailLogRepository:
    """Repository for `agent_guardrail_logs` (tenant DB, migration `0003_agent_and_process_logs`).
    Audits individual guardrail checks. Encrypts `raw_flagged_content` at rest."""

    def __init__(
        self,
        session: AsyncSession,
        crypto: GuardrailLogCrypto | None = None,
    ):
        self._session = session
        self._crypto = crypto

    async def create(
        self,
        *,
        tenant_id: uuid.UUID,
        session_id: uuid.UUID | None,
        agent_name: str,
        guardrail_layer: int,
        guardrail_rule: str,
        input_hash: str,
        trigger_reason: str | None = None,
        raw_flagged_content: str | None = None,
        action_taken: str,
        created_at: datetime | None = None,
    ) -> AgentGuardrailLog:
        # Encrypt raw_flagged_content at repository layer before writing to DB (Section 10g)
        encrypted_content = raw_flagged_content
        if raw_flagged_content is not None and self._crypto is not None:
            encrypted_content = self._crypto.encrypt(raw_flagged_content)

        log_entry = AgentGuardrailLog(
            log_id=uuid.uuid4(),
            tenant_id=tenant_id,
            session_id=session_id,
            agent_name=agent_name,
            guardrail_layer=guardrail_layer,
            guardrail_rule=guardrail_rule,
            input_hash=input_hash,
            trigger_reason=trigger_reason,
            raw_flagged_content=encrypted_content,
            action_taken=action_taken,
        )
        if created_at is not None:
            log_entry.created_at = created_at
        self._session.add(log_entry)
        await self._session.flush()
        return log_entry

    async def list_for_session(self, session_id: uuid.UUID) -> list[AgentGuardrailLog]:
        result = await self._session.execute(
            select(AgentGuardrailLog)
            .where(AgentGuardrailLog.session_id == session_id)
            .order_by(AgentGuardrailLog.created_at.asc())
        )
        return list(result.scalars().all())

    async def get_by_id(self, log_id: uuid.UUID) -> AgentGuardrailLog | None:
        result = await self._session.execute(
            select(AgentGuardrailLog).where(AgentGuardrailLog.log_id == log_id)
        )
        return result.scalar_one_or_none()

    def decrypt_flagged_content(self, log_entry: AgentGuardrailLog) -> str | None:
        if log_entry.raw_flagged_content is None:
            return None
        if self._crypto is None:
            return log_entry.raw_flagged_content
        return self._crypto.decrypt(log_entry.raw_flagged_content)
