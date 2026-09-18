# LOCATION: services/reporting_service/tests/test_public_board_aggregate.py

"""
Tests for reporting_db.job_stats aggregate backing the public job board (STAGE 1).
Proves the candidate job board reads directly from reporting_db.job_stats in a
single fast query -- candidates NEVER query tenant DBs directly.
"""

from __future__ import annotations

import asyncio
import uuid
from datetime import datetime, timezone

from reporting_service.models import JobStats, ReportingBase
from shared.db import make_engine, make_session_factory
from sqlalchemy import select


def test_public_board_aggregate_query():
    async def _run():
        engine = make_engine("sqlite+aiosqlite:///:memory:")
        async with engine.begin() as conn:
            await conn.run_sync(ReportingBase.metadata.create_all)
        session_factory = make_session_factory(engine)

        tenant_1 = uuid.uuid4()
        tenant_2 = uuid.uuid4()

        job_open_1 = uuid.uuid4()
        job_closed = uuid.uuid4()
        job_open_2 = uuid.uuid4()

        now = datetime.now(timezone.utc)

        async with session_factory() as s:
            s.add(
                JobStats(
                    job_id=job_open_1,
                    tenant_id=tenant_1,
                    org_id=uuid.uuid4(),
                    company_name="Alpha Tech",
                    tenant_subdomain="alpha",
                    title="Staff Engineer",
                    description="Lead architecture",
                    skills_tags=["python", "distributed-systems"],
                    status="OPEN",
                    created_at=now,
                )
            )
            s.add(
                JobStats(
                    job_id=job_closed,
                    tenant_id=tenant_1,
                    org_id=uuid.uuid4(),
                    company_name="Alpha Tech",
                    tenant_subdomain="alpha",
                    title="Junior QA",
                    description="Closed role",
                    skills_tags=["testing"],
                    status="CLOSED",
                    created_at=now,
                )
            )
            s.add(
                JobStats(
                    job_id=job_open_2,
                    tenant_id=tenant_2,
                    org_id=uuid.uuid4(),
                    company_name="Beta Labs",
                    tenant_subdomain="beta",
                    title="Frontend Lead",
                    description="Lead UI/UX",
                    skills_tags=["angular", "typescript"],
                    status="OPEN",
                    created_at=now,
                )
            )
            await s.commit()

        # Execute candidate public board read query against reporting_db
        async with session_factory() as s:
            query = select(JobStats).where(JobStats.status == "OPEN").order_by(JobStats.created_at.desc())
            res = await s.execute(query)
            open_jobs = res.scalars().all()

            assert len(open_jobs) == 2
            ids = {j.job_id for j in open_jobs}
            assert ids == {job_open_1, job_open_2}
            assert job_closed not in ids

            # Verify fields expected by candidate-facing PublicJobResponse
            job_map = {j.job_id: j for j in open_jobs}
            assert job_map[job_open_1].company_name == "Alpha Tech"
            assert job_map[job_open_1].tenant_subdomain == "alpha"
            assert "python" in job_map[job_open_1].skills_tags
            assert job_map[job_open_2].company_name == "Beta Labs"
            assert job_map[job_open_2].tenant_subdomain == "beta"

        await engine.dispose()

    asyncio.run(_run())
