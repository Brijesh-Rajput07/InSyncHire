# LOCATION: services/job_service/job_service/services/public_board_service.py

"""
Public candidate job board (Section: STAGE 1 — "Public listing on
candidate job board (via reporting_db aggregate — candidates NEVER
query tenant DB directly)").

*** PHASE 18 (M12) REAL REPORTING_DB AGGREGATE ***
The interim implementation scanned every active tenant DB directly.
Now that Reporting Service (M12) exists and consumes Kafka events to maintain
`reporting_db.job_stats`, this service reads from the pre-built aggregate table
directly in a single query. Candidates NEVER query tenant DBs directly.
"""

from __future__ import annotations

import logging
from typing import Any

from reporting_service.models import JobStats
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

logger = logging.getLogger("job_service.public_board_service")


class PublicBoardService:
    def __init__(
        self,
        reporting_session_factory: async_sessionmaker[AsyncSession],
    ):
        self._reporting_session_factory = reporting_session_factory

    async def list_open_jobs(self) -> list[dict[str, Any]]:
        """Returns plain dicts shaped like `PublicJobResponse`.

        Reads from reporting_db's pre-built aggregate (M12) in a single fast query.
        Candidates NEVER query tenant DBs directly.
        """
        async with self._reporting_session_factory() as session:
            res = await session.execute(
                select(JobStats)
                .where(JobStats.status == "OPEN")
                .order_by(JobStats.created_at.desc())
            )
            jobs = res.scalars().all()
            return [
                {
                    "job_id": j.job_id,
                    "tenant_id": j.tenant_id,
                    "tenant_subdomain": j.tenant_subdomain,
                    "company_name": j.company_name,
                    "title": j.title,
                    "description": j.description,
                    "skills_tags": j.skills_tags or [],
                    "experience_level": j.experience_level,
                    "location": j.location,
                    "salary_min": j.salary_min,
                    "salary_max": j.salary_max,
                    "application_count": j.application_count,
                    "created_at": j.created_at,
                    "interview_rounds": [
                        {
                            "round_number": r["round_number"],
                            "name": r["name"],
                            "type": r["type"],
                            "duration_minutes": r["duration_minutes"],
                        }
                        for r in (getattr(j, "interview_rounds", None) or [])
                    ],
                }
                for j in jobs
            ]