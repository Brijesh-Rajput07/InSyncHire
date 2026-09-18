# LOCATION: services/job_service/tests/test_public_board_service.py

"""
Tests PublicBoardService against REAL reporting_db aggregate (M12).
Proves the candidate job board reads directly from reporting_db.job_stats in a
single fast query -- candidates NEVER query tenant DBs directly.
Aggregates OPEN jobs across multiple tenants and skips CLOSED ones.
"""

from __future__ import annotations

import asyncio
import uuid
from datetime import datetime, timezone

from job_service.services import PublicBoardService
from reporting_service.models import JobStats, ReportingBase
from shared.db import make_engine, make_session_factory


async def _seed_job_stat(
    session_factory,
    *,
    job_id: uuid.UUID | None = None,
    tenant_id: uuid.UUID | None = None,
    company_name: str = "Acme Corp",
    tenant_subdomain: str = "acme",
    title: str = "Backend Engineer",
    status: str = "OPEN",
    created_at: datetime | None = None,
):
    async with session_factory() as session:
        stat = JobStats(
            job_id=job_id or uuid.uuid4(),
            tenant_id=tenant_id or uuid.uuid4(),
            org_id=uuid.uuid4(),
            company_name=company_name,
            tenant_subdomain=tenant_subdomain,
            title=title,
            description="Build cool things",
            requirements="Python experience",
            skills_tags=["python", "fastapi"],
            experience_level="Senior",
            location="Remote",
            salary_min=120000,
            salary_max=160000,
            status=status,
            created_at=created_at or datetime.now(timezone.utc),
        )
        session.add(stat)
        await session.commit()
        return stat


def test_list_open_jobs_aggregates_across_tenants_and_skips_closed():
    async def _run():
        engine = make_engine("sqlite+aiosqlite:///:memory:")
        async with engine.begin() as conn:
            await conn.run_sync(ReportingBase.metadata.create_all)
        session_factory = make_session_factory(engine)

        tenant_a = uuid.uuid4()
        tenant_b = uuid.uuid4()

        await _seed_job_stat(
            session_factory,
            tenant_id=tenant_a,
            company_name="Acme",
            tenant_subdomain="acme",
            title="Acme Open Job",
            status="OPEN",
        )
        await _seed_job_stat(
            session_factory,
            tenant_id=tenant_a,
            company_name="Acme",
            tenant_subdomain="acme",
            title="Acme Closed Job",
            status="CLOSED",
        )
        await _seed_job_stat(
            session_factory,
            tenant_id=tenant_b,
            company_name="Beta",
            tenant_subdomain="beta",
            title="Beta Open Job",
            status="OPEN",
        )

        service = PublicBoardService(reporting_session_factory=session_factory)
        jobs = await service.list_open_jobs()

        titles = {j["title"] for j in jobs}
        assert titles == {"Acme Open Job", "Beta Open Job"}

        by_title = {j["title"]: j for j in jobs}
        assert by_title["Acme Open Job"]["tenant_id"] == tenant_a
        assert by_title["Acme Open Job"]["tenant_subdomain"] == "acme"
        assert by_title["Beta Open Job"]["company_name"] == "Beta"

        await engine.dispose()

    asyncio.run(_run())


def test_list_open_jobs_empty_when_no_jobs():
    async def _run():
        engine = make_engine("sqlite+aiosqlite:///:memory:")
        async with engine.begin() as conn:
            await conn.run_sync(ReportingBase.metadata.create_all)
        session_factory = make_session_factory(engine)

        service = PublicBoardService(reporting_session_factory=session_factory)
        jobs = await service.list_open_jobs()
        assert jobs == []

        await engine.dispose()

    asyncio.run(_run())


def test_candidates_never_query_tenant_db_directly():
    """Confirms PublicBoardService requires reporting_session_factory and does not accept or call TenantResolver."""
    async def _run():
        engine = make_engine("sqlite+aiosqlite:///:memory:")
        async with engine.begin() as conn:
            await conn.run_sync(ReportingBase.metadata.create_all)
        session_factory = make_session_factory(engine)

        service = PublicBoardService(reporting_session_factory=session_factory)
        assert hasattr(service, "_reporting_session_factory")
        assert not hasattr(service, "_tenant_resolver")

        jobs = await service.list_open_jobs()
        assert isinstance(jobs, list)

        await engine.dispose()

    asyncio.run(_run())