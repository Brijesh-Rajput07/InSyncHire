# LOCATION: services/job_service/job_service/repositories/process_log_repository.py

"""Repository for `process_logs` (tenant DB)."""

from __future__ import annotations

import uuid
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models import ProcessLog


class ProcessLogRepository:
    def __init__(self, session: AsyncSession):
        self._session = session

    async def create(
        self,
        *,
        tenant_id: uuid.UUID,
        entity_type: str,
        entity_id: uuid.UUID,
        stage: str,
        actor_user_id: uuid.UUID | None,
        action: str,
        before_state: dict[str, Any] | None = None,
        after_state: dict[str, Any] | None = None,
        outcome: str | None = "SUCCESS",
        error_detail: str | None = None,
        trace_id: str | None = None,
    ) -> ProcessLog:
        log = ProcessLog(
            log_id=uuid.uuid4(),
            tenant_id=tenant_id,
            entity_type=entity_type,
            entity_id=entity_id,
            stage=stage,
            actor_user_id=actor_user_id,
            action=action,
            before_state=before_state,
            after_state=after_state,
            outcome=outcome,
            error_detail=error_detail,
            trace_id=trace_id,
        )
        self._session.add(log)
        await self._session.flush()
        return log

    async def list_for_entity(
        self, entity_type: str, entity_id: uuid.UUID
    ) -> list[ProcessLog]:
        result = await self._session.execute(
            select(ProcessLog)
            .where(
                ProcessLog.entity_type == entity_type,
                ProcessLog.entity_id == entity_id,
            )
            .order_by(ProcessLog.created_at.asc())
        )
        return list(result.scalars().all())
