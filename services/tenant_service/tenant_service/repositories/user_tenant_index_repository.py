# LOCATION: services/tenant_service/tenant_service/repositories/user_tenant_index_repository.py

"""Repository for `user_tenant_index` in insynchire_global (PROMPT_B1).

Enables O(1) cross-tenant workspace lookup for any user without
scanning individual tenant databases.
"""

from __future__ import annotations

import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..models import Tenant, UserTenantIndex


class UserTenantIndexRepository:
    def __init__(self, session_factory):
        self._session_factory = session_factory

    async def record_membership(
        self,
        *,
        user_id: uuid.UUID,
        tenant_id: uuid.UUID,
        role: str,
    ) -> None:
        """Upserts a user's role in a tenant into the global index."""
        async with self._session_factory() as session:
            stmt = select(UserTenantIndex).where(
                UserTenantIndex.user_id == user_id,
                UserTenantIndex.tenant_id == tenant_id,
            )
            result = await session.execute(stmt)
            existing = result.scalar_one_or_none()

            if existing is not None:
                existing.role = role
            else:
                entry = UserTenantIndex(
                    user_id=user_id,
                    tenant_id=tenant_id,
                    role=role,
                )
                session.add(entry)

            await session.commit()

    async def list_workspaces_for_user(self, user_id: uuid.UUID) -> list[dict]:
        """Lists all workspaces the user belongs to, joined with tenant metadata."""
        async with self._session_factory() as session:
            stmt = (
                select(
                    Tenant.tenant_id,
                    Tenant.subdomain,
                    Tenant.company_name,
                    UserTenantIndex.role,
                    Tenant.status,
                )
                .join(Tenant, Tenant.tenant_id == UserTenantIndex.tenant_id)
                .where(UserTenantIndex.user_id == user_id)
                .order_by(Tenant.company_name)
            )
            result = await session.execute(stmt)
            workspaces = []
            for row in result.all():
                workspaces.append(
                    {
                        "tenant_id": row.tenant_id,
                        "subdomain": row.subdomain,
                        "company_name": row.company_name,
                        "role": row.role,
                        "status": row.status,
                    }
                )
            return workspaces
