# LOCATION: services/reporting_service/reporting_service/routes/admin_routes.py

"""
System admin API surface for Reporting Service (Section 1 & PERMISSION_MATRIX).
All endpoints require role='system_admin' (fail closed on any other role).
"""

from __future__ import annotations

import uuid
from typing import Any

from auth_tokens import TokenPayload
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, ConfigDict
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..auth_dependency import enforce_system_admin
from ..dependencies import get_reporting_session
from ..models import (
    AgentStats,
    AuditTrail,
    ErrorLog,
    GuardrailLog,
    InterviewStats,
    JobStats,
    KafkaConsumerLag,
    TenantStats,
    UserStats,
)

router = APIRouter(prefix="/admin", tags=["admin"])


# ─────────────────────────────────────────────────────────────────────
# Response Schemas
# ─────────────────────────────────────────────────────────────────────

class TenantStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    tenant_id: uuid.UUID
    subdomain: str
    company_name: str
    status: str
    user_count: int
    job_count: int
    active_job_count: int
    application_count: int
    interview_count: int
    created_at: Any
    updated_at: Any


class ErrorLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    log_id: uuid.UUID
    service_name: str
    error_type: str
    message: str
    stack_trace: str | None
    trace_id: str
    tenant_id: uuid.UUID | None
    timestamp: Any


class GuardrailLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    log_id: uuid.UUID
    agent_name: str
    layer: int
    rule: str
    action_taken: str
    trigger_reason: str | None
    tenant_id: uuid.UUID | None
    session_id: uuid.UUID | None
    trace_id: str
    timestamp: Any


class GuardrailSummaryResponse(BaseModel):
    total_triggers: int
    total_blocked: int
    total_flagged: int
    by_rule: dict[str, int]
    by_agent: dict[str, int]
    recent_logs: list[GuardrailLogResponse]


class AuditTrailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    event_id: uuid.UUID
    event_type: str
    source_service: str | None
    actor_user_id: uuid.UUID | None
    tenant_id: uuid.UUID | None
    entity_type: str | None
    entity_id: str | None
    payload: dict
    trace_id: str
    timestamp: Any


class SystemOverviewResponse(BaseModel):
    total_tenants: int
    active_tenants: int
    total_jobs: int
    open_jobs: int
    total_applications: int
    total_interviews: int
    total_errors: int
    total_guardrail_blocks: int
    agents: list[dict[str, Any]]


class KafkaLagResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    topic: str
    last_processed_offset: int
    processed_count: int
    last_event_timestamp: Any
    updated_at: Any


# ─────────────────────────────────────────────────────────────────────
# Route Handlers
# ─────────────────────────────────────────────────────────────────────

@router.get("/tenants", response_model=list[TenantStatsResponse])
async def list_tenant_stats(
    status: str | None = None,
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    identity: TokenPayload = Depends(enforce_system_admin),
    session: AsyncSession = Depends(get_reporting_session),
):
    """Lists aggregated statistics across all tenants."""
    query = select(TenantStats)
    if status:
        query = query.where(TenantStats.status == status.upper())
    query = query.order_by(TenantStats.created_at.desc()).limit(limit).offset(offset)
    res = await session.execute(query)
    return list(res.scalars().all())


@router.get("/tenants/{tenant_id}", response_model=TenantStatsResponse)
async def get_tenant_stats(
    tenant_id: uuid.UUID,
    identity: TokenPayload = Depends(enforce_system_admin),
    session: AsyncSession = Depends(get_reporting_session),
):
    """Detailed statistics for a single tenant."""
    res = await session.execute(select(TenantStats).where(TenantStats.tenant_id == tenant_id))
    stats = res.scalar_one_or_none()
    if stats is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"Tenant stats not found for {tenant_id}")
    return stats


@router.get("/errors", response_model=list[ErrorLogResponse])
async def list_error_logs(
    service_name: str | None = None,
    error_type: str | None = None,
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    identity: TokenPayload = Depends(enforce_system_admin),
    session: AsyncSession = Depends(get_reporting_session),
):
    """Lists system error logs with optional filtering."""
    query = select(ErrorLog)
    if service_name:
        query = query.where(ErrorLog.service_name == service_name)
    if error_type:
        query = query.where(ErrorLog.error_type == error_type)
    query = query.order_by(ErrorLog.timestamp.desc()).limit(limit).offset(offset)
    res = await session.execute(query)
    return list(res.scalars().all())


@router.get("/guardrails", response_model=GuardrailSummaryResponse)
async def get_guardrail_frequency(
    agent_name: str | None = None,
    limit: int = Query(20, ge=1, le=100),
    identity: TokenPayload = Depends(enforce_system_admin),
    session: AsyncSession = Depends(get_reporting_session),
):
    """Summarizes guardrail trigger frequency (counts by rule, agent, action) and returns recent logs."""
    log_query = select(GuardrailLog)
    if agent_name:
        log_query = log_query.where(GuardrailLog.agent_name == agent_name)
    log_query = log_query.order_by(GuardrailLog.timestamp.desc()).limit(limit)
    logs_res = await session.execute(log_query)
    recent_logs = list(logs_res.scalars().all())

    # Calculate overall aggregates
    all_query = select(GuardrailLog)
    if agent_name:
        all_query = all_query.where(GuardrailLog.agent_name == agent_name)
    all_res = await session.execute(all_query)
    all_logs = list(all_res.scalars().all())

    total_triggers = len(all_logs)
    total_blocked = sum(1 for l in all_logs if l.action_taken == "BLOCKED")
    total_flagged = sum(1 for l in all_logs if l.action_taken == "FLAGGED")

    by_rule: dict[str, int] = {}
    by_agent: dict[str, int] = {}
    for l in all_logs:
        by_rule[l.rule] = by_rule.get(l.rule, 0) + 1
        by_agent[l.agent_name] = by_agent.get(l.agent_name, 0) + 1

    return GuardrailSummaryResponse(
        total_triggers=total_triggers,
        total_blocked=total_blocked,
        total_flagged=total_flagged,
        by_rule=by_rule,
        by_agent=by_agent,
        recent_logs=recent_logs,
    )


@router.get("/guardrails/logs", response_model=list[GuardrailLogResponse])
async def list_guardrail_logs(
    agent_name: str | None = None,
    action_taken: str | None = None,
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    identity: TokenPayload = Depends(enforce_system_admin),
    session: AsyncSession = Depends(get_reporting_session),
):
    """Lists granular guardrail event logs."""
    query = select(GuardrailLog)
    if agent_name:
        query = query.where(GuardrailLog.agent_name == agent_name)
    if action_taken:
        query = query.where(GuardrailLog.action_taken == action_taken.upper())
    query = query.order_by(GuardrailLog.timestamp.desc()).limit(limit).offset(offset)
    res = await session.execute(query)
    return list(res.scalars().all())


@router.get("/audit-trail", response_model=list[AuditTrailResponse])
async def list_audit_trail(
    topic: str | None = None,
    tenant_id: uuid.UUID | None = None,
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    identity: TokenPayload = Depends(enforce_system_admin),
    session: AsyncSession = Depends(get_reporting_session),
):
    """Unified audit trail across all Kafka event topics."""
    query = select(AuditTrail)
    if topic:
        query = query.where(AuditTrail.event_type == topic)
    if tenant_id:
        query = query.where(AuditTrail.tenant_id == tenant_id)
    query = query.order_by(AuditTrail.timestamp.desc()).limit(limit).offset(offset)
    res = await session.execute(query)
    return list(res.scalars().all())


@router.get("/overview", response_model=SystemOverviewResponse)
async def get_system_overview(
    identity: TokenPayload = Depends(enforce_system_admin),
    session: AsyncSession = Depends(get_reporting_session),
):
    """High-level system KPIs across all tenants, jobs, interviews, and agents."""
    tenants_res = await session.execute(select(TenantStats))
    tenants = list(tenants_res.scalars().all())

    total_tenants = len(tenants)
    active_tenants = sum(1 for t in tenants if t.status == "ACTIVE")
    total_jobs = sum(t.job_count for t in tenants)
    open_jobs = sum(t.active_job_count for t in tenants)
    total_applications = sum(t.application_count for t in tenants)
    total_interviews = sum(t.interview_count for t in tenants)

    errors_count_res = await session.execute(select(func.count(ErrorLog.log_id)))
    total_errors = errors_count_res.scalar() or 0

    blocks_count_res = await session.execute(
        select(func.count(GuardrailLog.log_id)).where(GuardrailLog.action_taken == "BLOCKED")
    )
    total_guardrail_blocks = blocks_count_res.scalar() or 0

    agents_res = await session.execute(select(AgentStats))
    agents = [
        {
            "agent_name": a.agent_name,
            "invocations_count": a.invocations_count,
            "guardrail_blocks_count": a.guardrail_blocks_count,
            "guardrail_flags_count": a.guardrail_flags_count,
            "avg_latency_ms": a.avg_latency_ms,
            "last_invoked_at": a.last_invoked_at,
        }
        for a in agents_res.scalars().all()
    ]

    return SystemOverviewResponse(
        total_tenants=total_tenants,
        active_tenants=active_tenants,
        total_jobs=total_jobs,
        open_jobs=open_jobs,
        total_applications=total_applications,
        total_interviews=total_interviews,
        total_errors=total_errors,
        total_guardrail_blocks=total_guardrail_blocks,
        agents=agents,
    )


@router.get("/kafka-lag", response_model=list[KafkaLagResponse])
async def get_kafka_consumer_lag(
    identity: TokenPayload = Depends(enforce_system_admin),
    session: AsyncSession = Depends(get_reporting_session),
):
    """Consumer processing offset and lag tracking across all Kafka topics."""
    res = await session.execute(select(KafkaConsumerLag).order_by(KafkaConsumerLag.topic))
    return list(res.scalars().all())
