# LOCATION: services/migration_service/alembic_tenant/versions/20260801_0007_chat_messages.py

"""add chat_messages (FIX-M9 -- Interview Service live room, chat persistence)

Revision ID: 0007_chat_messages
Revises: 0006_code_snapshots
Create Date: 2026-08-01

Extends the SAME tenant Alembic chain Migration Service owns and runs on
every new tenant provisioning. Existing tenants need this applied via
the system-admin `migrate-all-tenants` CLI command.

Columns:
  message_id (UUID PK), tenant_id (UUID NOT NULL), session_id (UUID NOT NULL),
  from_user_id (UUID NOT NULL), from_role (VARCHAR(30) NOT NULL),
  body (TEXT NOT NULL), sent_at (TIMESTAMPTZ NOT NULL).

RLS + tenant_id column follows the same pattern as every other tenant table since 0004.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "0007_chat_messages"
down_revision: Union[str, None] = "0006_code_snapshots"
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
        "chat_messages",
        sa.Column("message_id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("tenant_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("session_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("from_user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("from_role", sa.String(30), nullable=False),
        sa.Column("body", sa.Text(), nullable=False),
        sa.Column("sent_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index("ix_chat_messages_tenant_id", "chat_messages", ["tenant_id"])
    op.create_index("ix_chat_messages_session_id", "chat_messages", ["session_id"])
    _enable_rls("chat_messages")


def downgrade() -> None:
    op.execute('DROP POLICY IF EXISTS tenant_isolation_policy ON "chat_messages"')
    op.drop_table("chat_messages")
