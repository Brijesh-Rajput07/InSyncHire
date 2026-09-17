# LOCATION: services/interview_service/interview_service/repositories/agent_decision_log_repository.py

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models import AgentDecisionLog


class AgentDecisionLogRepository:
    """Repository for `agent_decision_logs` (tenant DB, migration `0003_agent_and_process_logs`).
    Audits each agent invocation and human override."""

    def __init__(self, session: AsyncSession):
        self._session = session

    async def create(
        self,
        *,
        tenant_id: uuid.UUID,
        session_id: uuid.UUID | None,
        agent_name: str,
        trigger_type: str,
        input_summary: str | None = None,
        output: dict[str, Any] | list[Any] | None = None,
        guardrail_actions_taken: list[dict[str, Any]] | None = None,
        human_override: bool = False,
        override_by: uuid.UUID | None = None,
        override_reason: str | None = None,
        fallback_triggered: bool = False,
        created_at: datetime | None = None,
    ) -> AgentDecisionLog:
        log_entry = AgentDecisionLog(
            log_id=uuid.uuid4(),
            tenant_id=tenant_id,
            session_id=session_id,
            agent_name=agent_name,
            trigger_type=trigger_type,
            input_summary=input_summary,
            output=output,
            guardrail_actions_taken=guardrail_actions_taken,
            human_override=human_override,
            override_by=override_by,
            override_reason=override_reason,
            fallback_triggered=fallback_triggered,
        )
        if created_at is not None:
            log_entry.created_at = created_at
        self._session.add(log_entry)
        await self._session.flush()
        return log_entry

    async def list_for_session(self, session_id: uuid.UUID) -> list[AgentDecisionLog]:
        result = await self._session.execute(
            select(AgentDecisionLog)
            .where(AgentDecisionLog.session_id == session_id)
            .order_by(AgentDecisionLog.created_at.asc())
        )
        return list(result.scalars().all())

    async def get_by_id(self, log_id: uuid.UUID) -> AgentDecisionLog | None:
        result = await self._session.execute(
            select(AgentDecisionLog).where(AgentDecisionLog.log_id == log_id)
        )
        return result.scalar_one_or_none()
