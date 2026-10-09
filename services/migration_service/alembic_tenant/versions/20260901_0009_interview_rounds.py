# LOCATION: services/migration_service/alembic_tenant/versions/20260901_0009_interview_rounds.py

"""add interview_rounds to job_openings, current_round / rejected_at_round to job_applications,
round_number to interview_sessions (PROMPT_B2 -- Interview Rounds).

Revision ID: 0009_interview_rounds
Revises: 0008_scorecards
Create Date: 2026-09-01

Extends the SAME tenant Alembic chain Migration Service owns and runs on
every new tenant provisioning. Existing tenants need this applied via
the system-admin `migrate-all-tenants` CLI command.

Changes:
- job_openings:
    interview_rounds (JSONB NOT NULL DEFAULT '[{"round_number": 1, "name": "Interview", "type": "CUSTOM", "duration_minutes": 60}]')
    Backfills existing rows with one round {1, "Interview", CUSTOM, 60}.
- job_applications:
    current_round (INT NOT NULL DEFAULT 0)
    rejected_at_round (INT NULL)
- interview_sessions:
    round_number (INT NULL)

RLS is unchanged because these tables already have tenant_id and tenant_isolation_policy.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "0009_interview_rounds"
down_revision: Union[str, None] = "0008_scorecards"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_DEFAULT_ROUNDS_JSON = '[{"round_number": 1, "name": "Interview", "type": "CUSTOM", "duration_minutes": 60}]'


def upgrade() -> None:
    # 1. Add interview_rounds to job_openings and backfill existing jobs
    op.add_column(
        "job_openings",
        sa.Column(
            "interview_rounds",
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=False,
            server_default=_DEFAULT_ROUNDS_JSON,
        ),
    )
    # Ensure any existing rows have the backfilled round
    op.execute(
        f"UPDATE job_openings SET interview_rounds = '{_DEFAULT_ROUNDS_JSON}'::jsonb "
        f"WHERE interview_rounds IS NULL OR interview_rounds = '[]'::jsonb"
    )

    # 2. Add current_round and rejected_at_round to job_applications
    op.add_column(
        "job_applications",
        sa.Column("current_round", sa.Integer(), nullable=False, server_default="0"),
    )
    op.add_column(
        "job_applications",
        sa.Column("rejected_at_round", sa.Integer(), nullable=True),
    )

    # 3. Add round_number to interview_sessions
    op.add_column(
        "interview_sessions",
        sa.Column("round_number", sa.Integer(), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("interview_sessions", "round_number")
    op.drop_column("job_applications", "rejected_at_round")
    op.drop_column("job_applications", "current_round")
    op.drop_column("job_openings", "interview_rounds")
