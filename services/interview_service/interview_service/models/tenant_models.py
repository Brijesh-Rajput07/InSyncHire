# LOCATION: services/interview_service/interview_service/models/tenant_models.py

"""
Models for `interview_sessions` / `interview_participants` (tenant DB,
migration `0005_interview_sessions`, M8) and `code_snapshots` (tenant
DB, migration `0006_code_snapshots`, M9). See each revision's docstring
for why every table here carries an explicit `tenant_id` column (RLS
requires one, even where Section 5's schema listing didn't spell it out
-- same precedent `0004_job_openings_and_applications` already
established for job_openings/job_applications).

`interviewer_ids`/`observer_ids` are stored as JSON lists of UUID
STRINGS (not native UUID objects) -- cross-dialect JSON columns can't
serialize `uuid.UUID` directly on SQLite (used in this repo's test
suites), so callers (repositories/services) are responsible for
`str(uuid)` on write and `uuid.UUID(...)` on read where a real UUID is
needed. This mirrors `job_openings.skills_tags`'s `list[str]` JSON
column precedent.
"""

from __future__ import annotations

import uuid
from datetime import datetime

from sqlalchemy import Boolean, DateTime, Integer, JSON, String, Text, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column

from shared.db import GUID

from .base import TenantBase


class InterviewSession(TenantBase):
    __tablename__ = "interview_sessions"

    session_id: Mapped[uuid.UUID] = mapped_column(GUID(), primary_key=True, default=uuid.uuid4)
    tenant_id: Mapped[uuid.UUID] = mapped_column(GUID(), nullable=False, index=True)
    job_id: Mapped[uuid.UUID] = mapped_column(GUID(), nullable=False, index=True)
    application_id: Mapped[uuid.UUID] = mapped_column(GUID(), nullable=False, index=True)
    candidate_user_id: Mapped[uuid.UUID] = mapped_column(GUID(), nullable=False, index=True)
    status: Mapped[str] = mapped_column(String(30), nullable=False, default="SCHEDULED")
    # status values: SCHEDULED | IN_PROGRESS | COMPLETED | CANCELLED
    scheduled_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    interviewer_ids: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    observer_ids: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    room_token: Mapped[str | None] = mapped_column(Text, nullable=True)
    # ^ encrypted at the application layer (interview_service.crypto.RoomTokenCrypto)
    # before being written here -- never plaintext at rest, same pattern as
    # tenants.db_connection_string in insynchire_global.
    recording_ref: Mapped[str | None] = mapped_column(Text, nullable=True)
    scheduled_by: Mapped[uuid.UUID] = mapped_column(GUID(), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    round_number: Mapped[int | None] = mapped_column(Integer, nullable=True)


class JobOpening(TenantBase):
    """Read-only reference to `job_openings` in tenant DB for interview scheduling."""

    __tablename__ = "job_openings"

    job_id: Mapped[uuid.UUID] = mapped_column(GUID(), primary_key=True)
    tenant_id: Mapped[uuid.UUID] = mapped_column(GUID(), nullable=False, index=True)
    interview_rounds: Mapped[list[dict]] = mapped_column(JSON, nullable=False, default=list)


class JobApplication(TenantBase):
    """Read-only reference to `job_applications` in tenant DB for interview scheduling."""

    __tablename__ = "job_applications"

    application_id: Mapped[uuid.UUID] = mapped_column(GUID(), primary_key=True)
    tenant_id: Mapped[uuid.UUID] = mapped_column(GUID(), nullable=False, index=True)
    job_id: Mapped[uuid.UUID] = mapped_column(GUID(), nullable=False, index=True)
    current_round: Mapped[int] = mapped_column(Integer, nullable=False, default=0)


class InterviewParticipant(TenantBase):
    __tablename__ = "interview_participants"
    __table_args__ = (
        UniqueConstraint("session_id", "user_id", name="uq_interview_participants_session_user"),
    )

    participant_id: Mapped[uuid.UUID] = mapped_column(GUID(), primary_key=True, default=uuid.uuid4)
    tenant_id: Mapped[uuid.UUID] = mapped_column(GUID(), nullable=False, index=True)
    session_id: Mapped[uuid.UUID] = mapped_column(GUID(), nullable=False, index=True)
    user_id: Mapped[uuid.UUID] = mapped_column(GUID(), nullable=False, index=True)
    role_in_session: Mapped[str] = mapped_column(String(30), nullable=False)
    # role_in_session values: company_admin | recruiter | interviewer | observer | candidate
    joined_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    left_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class CodeSnapshot(TenantBase):
    """M9: persisted history of the collaborative code editor's content
    during a live interview session (Section 5: 'code_snapshots: full
    history with diffs — enables playback'). Written by the WebSocket
    gateway's `code_update` message handler -- see `ws_gateway.py`.

    `captured_at` is this table's name for what Section 5 calls
    `timestamp` -- see migration `0006_code_snapshots`'s docstring for
    why."""

    __tablename__ = "code_snapshots"

    snapshot_id: Mapped[uuid.UUID] = mapped_column(GUID(), primary_key=True, default=uuid.uuid4)
    tenant_id: Mapped[uuid.UUID] = mapped_column(GUID(), nullable=False, index=True)
    session_id: Mapped[uuid.UUID] = mapped_column(GUID(), nullable=False, index=True)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    language: Mapped[str | None] = mapped_column(String(50), nullable=True)
    diff_from_prev: Mapped[str | None] = mapped_column(Text, nullable=True)
    snapshot_index: Mapped[int] = mapped_column(Integer, nullable=False)
    triggered_analysis: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    captured_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class AgentDecisionLog(TenantBase):
    """M10 Slice 3: structured audit trail of every agent invocation/decision
    (tenant DB, migration `0003_agent_and_process_logs`). Records trigger type,
    inputs, outputs, guardrail actions taken, and human overrides."""

    __tablename__ = "agent_decision_logs"

    log_id: Mapped[uuid.UUID] = mapped_column(GUID(), primary_key=True, default=uuid.uuid4)
    tenant_id: Mapped[uuid.UUID] = mapped_column(GUID(), nullable=False, index=True)
    session_id: Mapped[uuid.UUID | None] = mapped_column(GUID(), nullable=True, index=True)
    agent_name: Mapped[str] = mapped_column(String(100), nullable=False)
    trigger_type: Mapped[str] = mapped_column(String(100), nullable=False)
    input_summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    output: Mapped[dict | list | None] = mapped_column(JSON, nullable=True)
    guardrail_actions_taken: Mapped[list | dict | None] = mapped_column(JSON, nullable=True)
    human_override: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    override_by: Mapped[uuid.UUID | None] = mapped_column(GUID(), nullable=True)
    override_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    fallback_triggered: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class AgentGuardrailLog(TenantBase):
    """M10 Slice 3: audit trail for each guardrail check (Layers 1-5) triggered
    during agent execution (tenant DB, migration `0003_agent_and_process_logs`).
    `raw_flagged_content` is encrypted at the repository layer (Section 10g)."""

    __tablename__ = "agent_guardrail_logs"

    log_id: Mapped[uuid.UUID] = mapped_column(GUID(), primary_key=True, default=uuid.uuid4)
    tenant_id: Mapped[uuid.UUID] = mapped_column(GUID(), nullable=False, index=True)
    session_id: Mapped[uuid.UUID | None] = mapped_column(GUID(), nullable=True, index=True)
    agent_name: Mapped[str] = mapped_column(String(100), nullable=False)
    guardrail_layer: Mapped[int] = mapped_column(
        Integer, nullable=False)
    guardrail_rule: Mapped[str] = mapped_column(String(255), nullable=False)
    input_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    trigger_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    raw_flagged_content: Mapped[str | None] = mapped_column(Text, nullable=True)
    action_taken: Mapped[str] = mapped_column(String(20), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class ChatMessage(TenantBase):
    """FIX-M9: persisted history of the live interview text chat (Section 5:
    'chat_messages: persisted chat transcript', migration `0007_chat_messages`).
    Written by the WebSocket gateway's `chat` message handler (`ws_gateway.py`)."""

    __tablename__ = "chat_messages"

    message_id: Mapped[uuid.UUID] = mapped_column(GUID(), primary_key=True, default=uuid.uuid4)
    tenant_id: Mapped[uuid.UUID] = mapped_column(GUID(), nullable=False, index=True)
    session_id: Mapped[uuid.UUID] = mapped_column(GUID(), nullable=False, index=True)
    from_user_id: Mapped[uuid.UUID] = mapped_column(GUID(), nullable=False)
    from_role: Mapped[str] = mapped_column(String(30), nullable=False)
    body: Mapped[str] = mapped_column(Text, nullable=False)
    sent_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Scorecard(TenantBase):
    """M11: structured scorecard generated by Report Synthesis Agent
    (tenant DB, migration `0008_scorecards`). Persisted upon interviewer approval."""

    __tablename__ = "scorecards"

    scorecard_id: Mapped[uuid.UUID] = mapped_column(GUID(), primary_key=True, default=uuid.uuid4)
    tenant_id: Mapped[uuid.UUID] = mapped_column(GUID(), nullable=False, index=True)
    session_id: Mapped[uuid.UUID] = mapped_column(GUID(), nullable=False, index=True)
    candidate_user_id: Mapped[uuid.UUID] = mapped_column(GUID(), nullable=False, index=True)
    overall_recommendation: Mapped[str] = mapped_column(String(30), nullable=False)
    overall_summary: Mapped[str] = mapped_column(Text, nullable=False)
    recommendation_rationale: Mapped[str] = mapped_column(Text, nullable=False)
    dimensions: Mapped[dict | list] = mapped_column(JSON, nullable=False, default=dict)
    integrity_summary: Mapped[dict | list] = mapped_column(JSON, nullable=False, default=dict)
    evidence_citations: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    is_final: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True, onupdate=func.now())


class ScorecardApproval(TenantBase):
    """M11: record of human approval decision on a scorecard
    (tenant DB, migration `0008_scorecards`)."""

    __tablename__ = "scorecard_approvals"

    approval_id: Mapped[uuid.UUID] = mapped_column(GUID(), primary_key=True, default=uuid.uuid4)
    tenant_id: Mapped[uuid.UUID] = mapped_column(GUID(), nullable=False, index=True)
    scorecard_id: Mapped[uuid.UUID] = mapped_column(GUID(), nullable=False, index=True)
    approved_by_user_id: Mapped[uuid.UUID] = mapped_column(GUID(), nullable=False)
    decision: Mapped[str] = mapped_column(String(30), nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
