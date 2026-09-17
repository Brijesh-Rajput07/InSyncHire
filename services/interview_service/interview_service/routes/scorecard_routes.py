# LOCATION: services/interview_service/interview_service/routes/scorecard_routes.py

"""
`/scorecards*` routes (M11 Part 2 -- Phase 16).
Provides endpoints for retrieving scorecards, approving scorecards, and exporting
scorecards to PDF format.
"""

from __future__ import annotations

import uuid

from auth_tokens import TokenPayload
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from insynchire_events import Topics
from insynchire_events.schemas import ScorecardGeneratedEvent

from ..auth_dependency import enforce_permission_matrix
from ..dependencies import get_publish, get_tenant_resolver
from ..pdf_generator import render_scorecard_pdf
from ..repositories import ScorecardApprovalRepository, ScorecardRepository
from ..schemas import ScorecardResponse
from ..tenant_db import TenantResolver

router = APIRouter()


def _trace_id(request: Request) -> str:
    return request.headers.get("x-trace-id", str(uuid.uuid4()))


@router.get("/scorecards/{scorecard_id}", response_model=ScorecardResponse)
async def get_scorecard(
    scorecard_id: uuid.UUID,
    identity: TokenPayload = Depends(enforce_permission_matrix()),
    tenant_resolver: TenantResolver = Depends(get_tenant_resolver),
):
    session, _ = await tenant_resolver.get_session_for_tenant_id(identity.tenant_id)
    try:
        repo = ScorecardRepository(session)
        card = await repo.get_by_id(scorecard_id)
        if card is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, f"Scorecard {scorecard_id} not found")
        return ScorecardResponse.model_validate(card)
    finally:
        await session.close()


@router.get("/scorecards/{scorecard_id}/pdf")
async def export_scorecard_pdf(
    scorecard_id: uuid.UUID,
    identity: TokenPayload = Depends(enforce_permission_matrix()),
    tenant_resolver: TenantResolver = Depends(get_tenant_resolver),
):
    session, _ = await tenant_resolver.get_session_for_tenant_id(identity.tenant_id)
    try:
        repo = ScorecardRepository(session)
        card = await repo.get_by_id(scorecard_id)
        if card is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, f"Scorecard {scorecard_id} not found")

        pdf_bytes = render_scorecard_pdf(card)
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f'inline; filename="scorecard_{scorecard_id}.pdf"',
            },
        )
    finally:
        await session.close()


@router.post("/scorecards/{scorecard_id}/approve", response_model=ScorecardResponse)
async def approve_scorecard(
    scorecard_id: uuid.UUID,
    request: Request,
    identity: TokenPayload = Depends(enforce_permission_matrix()),
    tenant_resolver: TenantResolver = Depends(get_tenant_resolver),
    publish=Depends(get_publish),
):
    session, _ = await tenant_resolver.get_session_for_tenant_id(identity.tenant_id)
    try:
        repo = ScorecardRepository(session)
        card = await repo.get_by_id(scorecard_id)
        if card is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, f"Scorecard {scorecard_id} not found")

        card.is_final = True
        approval_repo = ScorecardApprovalRepository(session)
        await approval_repo.create(
            tenant_id=identity.tenant_id,
            scorecard_id=scorecard_id,
            approved_by_user_id=identity.user_id,
            decision="APPROVED",
            notes="Approved via HTTP API",
        )
        await session.commit()
        await session.refresh(card)

        await publish(
            Topics.SCORECARD_GENERATED.value,
            ScorecardGeneratedEvent(
                trace_id=_trace_id(request),
                tenant_id=identity.tenant_id,
                scorecard_id=card.scorecard_id,
                session_id=card.session_id,
                candidate_user_id=card.candidate_user_id,
                overall_recommendation=card.overall_recommendation,
                is_final=True,
            ),
        )
        return ScorecardResponse.model_validate(card)
    finally:
        await session.close()



@router.get("/interviews/{session_id}/scorecard", response_model=ScorecardResponse)
async def get_interview_scorecard(
    session_id: uuid.UUID,
    identity: TokenPayload = Depends(enforce_permission_matrix()),
    tenant_resolver: TenantResolver = Depends(get_tenant_resolver),
):
    session, _ = await tenant_resolver.get_session_for_tenant_id(identity.tenant_id)
    try:
        repo = ScorecardRepository(session)
        card = await repo.get_by_session_id(session_id)
        if card is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, f"Scorecard for session {session_id} not found")
        return ScorecardResponse.model_validate(card)
    finally:
        await session.close()
