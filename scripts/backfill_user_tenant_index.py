# LOCATION: scripts/backfill_user_tenant_index.py

"""
Backfill script for populating `user_tenant_index` in insynchire_global
from all existing tenant databases (PROMPT_B1).

Scans all active tenants in insynchire_global, decrypts each tenant DB connection
string, reads active memberships from `tenant_user_memberships`, and upserts
them into `user_tenant_index`.

Usage:
  python scripts/backfill_user_tenant_index.py --global-dsn <dsn> --crypto-key <key>
"""

from __future__ import annotations

import argparse
import asyncio
import logging
import os
import sys
import uuid
from typing import Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

# Add repository root to sys.path if not present
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from shared.db import make_engine, make_session_factory
from shared.db.crypto import ConnectionStringCrypto
from services.tenant_service.tenant_service.models import (
    Tenant,
    TenantUserMembership,
    UserTenantIndex,
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("backfill_user_tenant_index")


async def backfill_tenant_memberships(
    *,
    global_session_factory,
    crypto: ConnectionStringCrypto,
) -> dict[str, int]:
    """Scans all active tenants, reads their tenant_user_memberships,
    and populates user_tenant_index in insynchire_global."""
    stats = {"tenants_scanned": 0, "memberships_indexed": 0, "errors": 0}

    async with global_session_factory() as global_session:
        stmt = select(Tenant).where(Tenant.status == "ACTIVE")
        result = await global_session.execute(stmt)
        tenants = result.scalars().all()

    logger.info("Found %d active tenant(s) to process", len(tenants))

    for tenant in tenants:
        stats["tenants_scanned"] += 1
        if not tenant.db_connection_string:
            logger.warning("Tenant %s (%s) has no db_connection_string; skipping", tenant.tenant_id, tenant.subdomain)
            continue

        try:
            decrypted_dsn = crypto.decrypt(tenant.db_connection_string)
            tenant_engine = make_engine(decrypted_dsn)
            tenant_session_factory = make_session_factory(tenant_engine)

            async with tenant_session_factory() as tenant_session:
                m_stmt = select(TenantUserMembership).where(
                    TenantUserMembership.tenant_id == tenant.tenant_id,
                    TenantUserMembership.is_active == True,  # noqa: E712
                )
                m_result = await tenant_session.execute(m_stmt)
                memberships = m_result.scalars().all()

            await tenant_engine.dispose()

            logger.info("Tenant %s (%s): found %d active membership(s)", tenant.tenant_id, tenant.subdomain, len(memberships))

            async with global_session_factory() as global_session:
                for m in memberships:
                    idx_stmt = select(UserTenantIndex).where(
                        UserTenantIndex.user_id == m.user_id,
                        UserTenantIndex.tenant_id == m.tenant_id,
                    )
                    idx_res = await global_session.execute(idx_stmt)
                    existing = idx_res.scalar_one_or_none()

                    if existing is not None:
                        existing.role = m.role
                    else:
                        global_session.add(
                            UserTenantIndex(
                                user_id=m.user_id,
                                tenant_id=m.tenant_id,
                                role=m.role,
                            )
                        )
                    stats["memberships_indexed"] += 1
                await global_session.commit()

        except Exception as exc:
            logger.error("Error backfilling tenant %s: %s", tenant.tenant_id, exc, exc_info=True)
            stats["errors"] += 1

    logger.info(
        "Backfill complete: %d tenant(s) scanned, %d membership(s) indexed, %d error(s)",
        stats["tenants_scanned"],
        stats["memberships_indexed"],
        stats["errors"],
    )
    return stats


async def main():
    parser = argparse.ArgumentParser(description="Backfill user_tenant_index in insynchire_global")
    parser.add_argument(
        "--global-dsn",
        default=os.getenv("GLOBAL_DB_DSN", "postgresql+asyncpg://postgres:postgres@localhost:5432/insynchire_global"),
        help="Global DB connection string",
    )
    parser.add_argument(
        "--crypto-key",
        default=os.getenv("CONNECTION_STRING_ENCRYPTION_KEY", ""),
        help="AES key used to decrypt tenant db_connection_strings",
    )
    args = parser.parse_args()

    if not args.crypto_key:
        logger.error("CONNECTION_STRING_ENCRYPTION_KEY must be provided via --crypto-key or env var")
        sys.exit(1)

    crypto = ConnectionStringCrypto(key=args.crypto_key)
    global_engine = make_engine(args.global_dsn)
    global_session_factory = make_session_factory(global_engine)

    try:
        await backfill_tenant_memberships(
            global_session_factory=global_session_factory,
            crypto=crypto,
        )
    finally:
        await global_engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
