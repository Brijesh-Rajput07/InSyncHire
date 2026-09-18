# LOCATION: services/reporting_service/reporting_service/main.py

"""
Reporting Service entrypoint (InSyncHire M12).
Provides:
1. System admin REST API (/admin/*, system_admin role only)
2. Headless Kafka consumer of EVERY topic in insynchire_events.Topics

Run API locally:
  python -m reporting_service.main api

Run headless consumer worker:
  python -m reporting_service.main serve
"""

from __future__ import annotations

import asyncio
import sys

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import get_config
from .consumer import run_consumer
from .dependencies import get_reporting_session_factory
from .routes import admin_router

app = FastAPI(
    title="InSyncHire Reporting Service",
    description="System admin analytics, reporting_db management, and Kafka consumer aggregator.",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(admin_router)


@app.get("/health", tags=["health"])
async def health_check():
    return {"status": "healthy", "service": "reporting_service"}


def main() -> None:
    if len(sys.argv) < 2 or sys.argv[1] not in ("serve", "api"):
        print("Usage: python -m reporting_service.main [serve|api]")
        sys.exit(1)

    mode = sys.argv[1]
    if mode == "serve":
        config = get_config()
        session_factory = get_reporting_session_factory()
        print(f"Starting Reporting Service headless Kafka consumer (group={config.kafka_consumer_group})...")
        asyncio.run(run_consumer(session_factory, group_id=config.kafka_consumer_group))
    elif mode == "api":
        import uvicorn

        print("Starting Reporting Service API server on port 8008...")
        uvicorn.run("reporting_service.main:app", host="0.0.0.0", port=8008, reload=True)


if __name__ == "__main__":
    main()
