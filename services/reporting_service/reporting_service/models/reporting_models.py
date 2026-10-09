# LOCATION: services/reporting_service/reporting_service/models/reporting_models.py

"""
SQLAlchemy models for `reporting_db` (system admin read DB — Kafka-fed ONLY).

Tables:
1. tenant_stats: aggregated tenant metrics
2. user_stats: aggregated user activity
3. job_stats: aggregated job metrics (also pre-built aggregate for /public/jobs)
4. interview_stats: aggregated interview metrics
5. agent_stats: AI agent metrics & invocation counts
6. error_logs: system-wide error event logs
7. guardrail_logs: guardrail evaluations and block/flag actions
8. audit_trail: unified event audit log across all Kafka topics
9. kafka_consumer_lag: tracks consumption offset and event processing lag
"""

from __future__ import annotations

import uuid
from datetime import datetime

from shared.db import GUID
from sqlalchemy import Boolean, DateTime, Float, Integer, JSON, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from .base import ReportingBase


class TenantStats(ReportingBase):
    __tablename__ = "tenant_stats"

    tenant_id: Mapped[uuid.UUID] = mapped_column(GUID(), primary_key=True)
    subdomain: Mapped[str] = mapped_column(String(100), nullable=False, default="")
    company_name: Mapped[str] = mapped_column(String(255), nullable=False, default="")
    status: Mapped[str] = mapped_column(String(30), nullable=False, default="INITIATED")
    user_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    job_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    active_job_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    application_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    interview_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )


class UserStats(ReportingBase):
    __tablename__ = "user_stats"

    user_id: Mapped[uuid.UUID] = mapped_column(GUID(), primary_key=True)
    tenant_id: Mapped[uuid.UUID | None] = mapped_column(GUID(), nullable=True)
    account_type: Mapped[str] = mapped_column(String(50), nullable=False, default="unknown")
    role: Mapped[str | None] = mapped_column(String(50), nullable=True)
    application_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    interview_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    last_active_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class JobStats(ReportingBase):
    __tablename__ = "job_stats"

    job_id: Mapped[uuid.UUID] = mapped_column(GUID(), primary_key=True)
    tenant_id: Mapped[uuid.UUID] = mapped_column(GUID(), nullable=False, index=True)
    org_id: Mapped[uuid.UUID | None] = mapped_column(GUID(), nullable=True)
    company_name: Mapped[str] = mapped_column(String(255), nullable=False, default="")
    tenant_subdomain: Mapped[str] = mapped_column(String(100), nullable=False, default="")
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    requirements: Mapped[str | None] = mapped_column(Text, nullable=True)
    skills_tags: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    experience_level: Mapped[str | None] = mapped_column(String(50), nullable=True)
    location: Mapped[str | None] = mapped_column(String(255), nullable=True)
    salary_min: Mapped[int | None] = mapped_column(Integer, nullable=True)
    salary_max: Mapped[int | None] = mapped_column(Integer, nullable=True)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="OPEN", index=True)
    application_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    interview_rounds: Mapped[list[dict]] = mapped_column(JSON, nullable=False, default=list)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), index=True)
    closed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )


class InterviewStats(ReportingBase):
    __tablename__ = "interview_stats"

    session_id: Mapped[uuid.UUID] = mapped_column(GUID(), primary_key=True)
    tenant_id: Mapped[uuid.UUID] = mapped_column(GUID(), nullable=False, index=True)
    job_id: Mapped[uuid.UUID] = mapped_column(GUID(), nullable=False, index=True)
    candidate_user_id: Mapped[uuid.UUID] = mapped_column(GUID(), nullable=False)
    interviewer_ids: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    status: Mapped[str] = mapped_column(String(30), nullable=False, default="SCHEDULED")
    scheduled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    integrity_flagged: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    scorecard_generated: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    recommendation: Mapped[str | None] = mapped_column(String(50), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )


class AgentStats(ReportingBase):
    __tablename__ = "agent_stats"

    agent_name: Mapped[str] = mapped_column(String(100), primary_key=True)
    invocations_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    guardrail_blocks_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    guardrail_flags_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    avg_latency_ms: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    last_invoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class ErrorLog(ReportingBase):
    __tablename__ = "error_logs"

    log_id: Mapped[uuid.UUID] = mapped_column(GUID(), primary_key=True, default=uuid.uuid4)
    service_name: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    error_type: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    stack_trace: Mapped[str | None] = mapped_column(Text, nullable=True)
    trace_id: Mapped[str] = mapped_column(String(100), nullable=False, default="unset")
    tenant_id: Mapped[uuid.UUID | None] = mapped_column(GUID(), nullable=True, index=True)
    timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), index=True)


class GuardrailLog(ReportingBase):
    __tablename__ = "guardrail_logs"

    log_id: Mapped[uuid.UUID] = mapped_column(GUID(), primary_key=True, default=uuid.uuid4)
    agent_name: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    layer: Mapped[int] = mapped_column(Integer, nullable=False)
    rule: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    action_taken: Mapped[str] = mapped_column(String(20), nullable=False, index=True)  # "ALLOWED", "FLAGGED", "BLOCKED"
    trigger_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    tenant_id: Mapped[uuid.UUID | None] = mapped_column(GUID(), nullable=True, index=True)
    session_id: Mapped[uuid.UUID | None] = mapped_column(GUID(), nullable=True)
    trace_id: Mapped[str] = mapped_column(String(100), nullable=False, default="unset")
    timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), index=True)


class AuditTrail(ReportingBase):
    __tablename__ = "audit_trail"

    event_id: Mapped[uuid.UUID] = mapped_column(GUID(), primary_key=True)
    event_type: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    source_service: Mapped[str | None] = mapped_column(String(100), nullable=True)
    actor_user_id: Mapped[uuid.UUID | None] = mapped_column(GUID(), nullable=True)
    tenant_id: Mapped[uuid.UUID | None] = mapped_column(GUID(), nullable=True, index=True)
    entity_type: Mapped[str | None] = mapped_column(String(100), nullable=True)
    entity_id: Mapped[str | None] = mapped_column(String(100), nullable=True)
    payload: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    trace_id: Mapped[str] = mapped_column(String(100), nullable=False, default="unset")
    timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), index=True)


class KafkaConsumerLag(ReportingBase):
    __tablename__ = "kafka_consumer_lag"

    topic: Mapped[str] = mapped_column(String(100), primary_key=True)
    last_processed_offset: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    processed_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    last_event_timestamp: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
