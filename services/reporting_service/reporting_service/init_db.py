# LOCATION: services/reporting_service/reporting_service/init_db.py

"""
One-shot database initializer for reporting_db.
Creates all reporting tables (tenant_stats, user_stats, job_stats, etc.)
if they do not already exist.
"""

from __future__ import annotations

import asyncio
import logging

from reporting_service.config import get_config
from reporting_service.models import ReportingBase
from shared.db import make_engine

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("reporting_service.init_db")


async def init_reporting_tables() -> None:
    config = get_config()
    logger.info("Initializing reporting_db at %s", config.reporting_db_dsn)
    engine = make_engine(config.reporting_db_dsn)
    async with engine.begin() as conn:
        await conn.run_sync(ReportingBase.metadata.create_all)
    await engine.dispose()
    logger.info("reporting_db schema initialized successfully.")


if __name__ == "__main__":
    asyncio.run(init_reporting_tables())
