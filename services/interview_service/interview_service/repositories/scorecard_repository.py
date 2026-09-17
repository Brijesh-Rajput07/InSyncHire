# LOCATION: services/interview_service/interview_service/repositories/scorecard_repository.py

from __future__ import annotations

import uuid
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models import Scorecard, ScorecardApproval


class ScorecardRepository:
    """Repository for `scorecards` (tenant DB, migration `0008_scorecards`, M11).
    Handles persistence and retrieval of structured evaluation scorecards."""

    def __init__(self, session: AsyncSession):
        self._session = session

    async def create(
        self,
        *,
        scorecard_id: uuid.UUID | None = None,
        tenant_id: uuid.UUID,
        session_id: uuid.UUID,
        candidate_user_id: uuid.UUID,
        overall_recommendation: str,
        overall_summary: str,
        recommendation_rationale: str,
        dimensions: dict[str, Any] | list[Any] | None = None,
        integrity_summary: dict[str, Any] | None = None,
        evidence_citations: list[str] | None = None,
        is_final: bool = False,
    ) -> Scorecard:
        card = Scorecard(
            scorecard_id=scorecard_id or uuid.uuid4(),
            tenant_id=tenant_id,
            session_id=session_id,
            candidate_user_id=candidate_user_id,
            overall_recommendation=overall_recommendation,
            overall_summary=overall_summary,
            recommendation_rationale=recommendation_rationale,
            dimensions=dimensions or {},
            integrity_summary=integrity_summary or {},
            evidence_citations=evidence_citations or [],
            is_final=is_final,
        )
        self._session.add(card)
        await self._session.flush()
        return card

    async def get_by_id(self, scorecard_id: uuid.UUID) -> Scorecard | None:
        result = await self._session.execute(
            select(Scorecard).where(Scorecard.scorecard_id == scorecard_id)
        )
        return result.scalar_one_or_none()

    async def get_by_session_id(self, session_id: uuid.UUID) -> Scorecard | None:
        result = await self._session.execute(
            select(Scorecard)
            .where(Scorecard.session_id == session_id)
            .order_by(Scorecard.created_at.desc())
        )
        return result.scalars().first()

    async def mark_final(self, scorecard_id: uuid.UUID) -> Scorecard | None:
        card = await self.get_by_id(scorecard_id)
        if card is not None:
            card.is_final = True
            await self._session.flush()
        return card


class ScorecardApprovalRepository:
    """Repository for `scorecard_approvals` (tenant DB, migration `0008_scorecards`, M11).
    Records human approval actions on synthesized scorecards."""

    def __init__(self, session: AsyncSession):
        self._session = session

    async def create(
        self,
        *,
        tenant_id: uuid.UUID,
        scorecard_id: uuid.UUID,
        approved_by_user_id: uuid.UUID,
        decision: str,
        notes: str | None = None,
    ) -> ScorecardApproval:
        approval = ScorecardApproval(
            approval_id=uuid.uuid4(),
            tenant_id=tenant_id,
            scorecard_id=scorecard_id,
            approved_by_user_id=approved_by_user_id,
            decision=decision,
            notes=notes,
        )
        self._session.add(approval)
        await self._session.flush()
        return approval

    async def list_for_scorecard(self, scorecard_id: uuid.UUID) -> list[ScorecardApproval]:
        result = await self._session.execute(
            select(ScorecardApproval)
            .where(ScorecardApproval.scorecard_id == scorecard_id)
            .order_by(ScorecardApproval.created_at.asc())
        )
        return list(result.scalars().all())
