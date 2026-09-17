# LOCATION: services/migration_service/alembic_tenant/versions/20260801_0008_scorecards.py

"""add scorecards, scorecard_approvals (M11 -- Interview Service, scorecard workflow)

Revision ID: 0008_scorecards
Revises: 0007_chat_messages
Create Date: 2026-08-01

Extends the SAME tenant Alembic chain Migration Service owns and runs on
every new tenant provisioning. Existing tenants need this applied via
the system-admin `migrate-all-tenants` CLI command.

Tables:
- scorecards:
    scorecard_id (UUID PK), tenant_id (UUID NOT NULL), session_id (UUID NOT NULL),
    candidate_user_id (UUID NOT NULL), overall_recommendation (VARCHAR(30) NOT NULL),
    overall_summary (TEXT NOT NULL), recommendation_rationale (TEXT NOT NULL),
    dimensions (JSONB NOT NULL), integrity_summary (JSONB NOT NULL),
    evidence_citations (JSONB NOT NULL), is_final (BOOLEAN NOT NULL DEFAULT FALSE),
    created_at (TIMESTAMPTZ NOT NULL), updated_at (TIMESTAMPTZ NULL).

- scorecard_approvals:
    approval_id (UUID PK), tenant_id (UUID NOT NULL), scorecard_id (UUID NOT NULL),
    approved_by_user_id (UUID NOT NULL), decision (VARCHAR(30) NOT NULL),
    notes (TEXT NULL), created_at (TIMESTAMPTZ NOT NULL).

RLS + tenant_id column follows the same pattern as every other tenant table since 0004.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "0008_scorecards"
down_revision: Union[str, None] = "0007_chat_messages"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _enable_rls(table_name: str) -> None:
    op.execute(f'ALTER TABLE "{table_name}" ENABLE ROW LEVEL SECURITY')
    op.execute(
        f'CREATE POLICY tenant_isolation_policy ON "{table_name}" '
        f"USING (tenant_id = current_setting('app.current_tenant_id')::uuid)"
    )


def upgrade() -> None:
    op.create_table(
        "scorecards",
        sa.Column("scorecard_id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("tenant_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("session_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("candidate_user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("overall_recommendation", sa.String(30), nullable=False),
        sa.Column("overall_summary", sa.Text(), nullable=False),
        sa.Column("recommendation_rationale", sa.Text(), nullable=False),
        sa.Column("dimensions", postgresql.JSONB(), nullable=False, server_default="{}"),
        sa.Column("integrity_summary", postgresql.JSONB(), nullable=False, server_default="{}"),
        sa.Column("evidence_citations", postgresql.JSONB(), nullable=False, server_default="[]"),
        sa.Column("is_final", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index("ix_scorecards_tenant_id", "scorecards", ["tenant_id"])
    op.create_index("ix_scorecards_session_id", "scorecards", ["session_id"])
    op.create_index("ix_scorecards_candidate_user_id", "scorecards", ["candidate_user_id"])
    _enable_rls("scorecards")

    op.create_table(
        "scorecard_approvals",
        sa.Column("approval_id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("tenant_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("scorecard_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("approved_by_user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("decision", sa.String(30), nullable=False),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index("ix_scorecard_approvals_tenant_id", "scorecard_approvals", ["tenant_id"])
    op.create_index("ix_scorecard_approvals_scorecard_id", "scorecard_approvals", ["scorecard_id"])
    _enable_rls("scorecard_approvals")


def downgrade() -> None:
    op.execute('DROP POLICY IF EXISTS tenant_isolation_policy ON "scorecard_approvals"')
    op.drop_table("scorecard_approvals")
    op.execute('DROP POLICY IF EXISTS tenant_isolation_policy ON "scorecards"')
    op.drop_table("scorecards")
