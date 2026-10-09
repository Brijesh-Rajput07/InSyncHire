# LOCATION: services/migration_service/alembic_global/versions/20260101_0002_user_tenant_index.py

"""add user_tenant_index table

Revision ID: 0002_user_tenant_index
Revises: 0001_initial
Create Date: 2026-01-02
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "0002_user_tenant_index"
down_revision: Union[str, None] = "0001_initial"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "user_tenant_index",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("global_users.user_id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "tenant_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("tenants.tenant_id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("role", sa.String(50), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.UniqueConstraint("user_id", "tenant_id", name="uq_user_tenant_index_user_tenant"),
    )
    op.create_index("ix_user_tenant_index_user_id", "user_tenant_index", ["user_id"])
    op.create_index("ix_user_tenant_index_tenant_id", "user_tenant_index", ["tenant_id"])


def downgrade() -> None:
    op.drop_table("user_tenant_index")
