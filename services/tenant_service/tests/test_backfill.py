# LOCATION: services/tenant_service/tests/test_backfill.py

"""
Tests for scripts/backfill_user_tenant_index.py (PROMPT_B1).
Verifies that existing active tenant memberships are read and backfilled
into user_tenant_index in insynchire_global.
"""

from __future__ import annotations

import asyncio
import os
import sys
import uuid
from pathlib import Path

# Ensure repo root is on sys.path
_REPO_ROOT = str(Path(__file__).resolve().parent.parent.parent.parent)
if _REPO_ROOT not in sys.path:
    sys.path.insert(0, _REPO_ROOT)

import pytest
from scripts.backfill_user_tenant_index import backfill_tenant_memberships
from shared.db import make_session_factory
from tenant_service.models import GlobalBase, Organization, TenantUserMembership, UserTenantIndex
from tenant_service.repositories import UserTenantIndexRepository
from tenant_service.tenant_db import TenantResolver

from .conftest import build_global_test_engine, build_test_crypto, seed_active_tenant


def test_backfill_tenant_memberships():
    async def _run():
        engine = build_global_test_engine()
        async with engine.begin() as conn:
            await conn.run_sync(GlobalBase.metadata.create_all)
        session_factory = make_session_factory(engine)
        crypto = build_test_crypto()

        # Seed two tenants
        user_1 = uuid.uuid4()
        user_2 = uuid.uuid4()

        tenant_1 = await seed_active_tenant(
            session_factory,
            crypto,
            subdomain="acme",
            company_name="Acme Corp",
            company_domain="acme.com",
            created_by_user_id=user_1,
        )
        tenant_2 = await seed_active_tenant(
            session_factory,
            crypto,
            subdomain="wayne",
            company_name="Wayne Enterprises",
            company_domain="wayne.com",
            created_by_user_id=user_2,
        )

        resolver = TenantResolver(global_session_factory=session_factory, crypto=crypto)

        # Directly populate tenant memberships in tenant DBs (simulating legacy data before B1)
        session_1, _ = await resolver.get_session_for_tenant_id(tenant_1.tenant_id)
        org_1 = Organization(tenant_id=tenant_1.tenant_id, name="Acme Corp")
        session_1.add(org_1)
        await session_1.flush()
        m1 = TenantUserMembership(
            user_id=user_1,
            tenant_id=tenant_1.tenant_id,
            org_id=org_1.org_id,
            role="company_admin",
            is_active=True,
        )
        session_1.add(m1)
        await session_1.commit()
        await session_1.close()

        session_2, _ = await resolver.get_session_for_tenant_id(tenant_2.tenant_id)
        org_2 = Organization(tenant_id=tenant_2.tenant_id, name="Wayne Enterprises")
        session_2.add(org_2)
        await session_2.flush()
        m2 = TenantUserMembership(
            user_id=user_1,  # user_1 is ALSO a recruiter at Wayne Enterprises
            tenant_id=tenant_2.tenant_id,
            org_id=org_2.org_id,
            role="recruiter",
            is_active=True,
        )
        session_2.add(m2)
        await session_2.commit()
        await session_2.close()

        # Before backfill: index is empty
        index_repo = UserTenantIndexRepository(session_factory)
        workspaces_before = await index_repo.list_workspaces_for_user(user_1)
        assert len(workspaces_before) == 0

        # Run backfill
        stats = await backfill_tenant_memberships(
            global_session_factory=session_factory,
            crypto=crypto,
        )

        assert stats["tenants_scanned"] == 2
        assert stats["memberships_indexed"] == 2
        assert stats["errors"] == 0

        # After backfill: user_1 has both workspaces in the index!
        workspaces_after = await index_repo.list_workspaces_for_user(user_1)
        assert len(workspaces_after) == 2
        subdomains = {ws["subdomain"] for ws in workspaces_after}
        assert subdomains == {"acme", "wayne"}

        await engine.dispose()

    asyncio.run(_run())
