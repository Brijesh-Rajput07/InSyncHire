# LOCATION: services/tenant_service/tests/test_workspaces_route.py

"""
Tests for GET /tenant/workspaces (PROMPT_B1).
Tests multi-tenant user workspaces list, empty list for candidate,
unauthenticated access (401), and index population on provisioning/invite acceptance.
"""

from __future__ import annotations

import asyncio
import uuid

import httpx
import pytest
from auth_tokens import TokenService, generate_rsa_keypair_pem
from cryptography.fernet import Fernet
from shared.db import make_session_factory
from tenant_service import auth_dependency
from tenant_service.dependencies import (
    get_tenant_resolver,
    get_token_service,
    get_user_tenant_index_repository,
)
from tenant_service.main import app
from tenant_service.models import GlobalBase, GlobalUser, Tenant
from tenant_service.repositories import UserTenantIndexRepository
from tenant_service.tenant_db import TenantResolver

from .conftest import (
    build_fake_redis,
    build_global_test_engine,
    build_test_crypto,
    build_test_fingerprint,
    seed_active_tenant,
)


def _build_token_service(redis) -> TokenService:
    private_pem, public_pem = generate_rsa_keypair_pem()
    return TokenService(
        private_key_pem=private_pem,
        public_key_pem=public_pem,
        fernet_key=Fernet.generate_key().decode(),
        redis=redis,
    )


def test_workspaces_multi_tenant_user():
    async def _run():
        engine = build_global_test_engine()
        async with engine.begin() as conn:
            await conn.run_sync(GlobalBase.metadata.create_all)
        session_factory = make_session_factory(engine)
        crypto = build_test_crypto()

        user_id = uuid.uuid4()
        tenant_1 = await seed_active_tenant(
            session_factory,
            crypto,
            subdomain="acme",
            company_name="Acme Corp",
            company_domain="acme.com",
            created_by_user_id=user_id,
        )
        tenant_2 = await seed_active_tenant(
            session_factory,
            crypto,
            subdomain="stark",
            company_name="Stark Industries",
            company_domain="stark.com",
            created_by_user_id=uuid.uuid4(),
        )

        index_repo = UserTenantIndexRepository(session_factory)
        await index_repo.record_membership(
            user_id=user_id,
            tenant_id=tenant_1.tenant_id,
            role="company_admin",
        )
        await index_repo.record_membership(
            user_id=user_id,
            tenant_id=tenant_2.tenant_id,
            role="interviewer",
        )

        redis = build_fake_redis()
        token_service = _build_token_service(redis)
        auth_dependency.configure(token_service)

        resolver = TenantResolver(global_session_factory=session_factory, crypto=crypto)

        app.dependency_overrides[get_tenant_resolver] = lambda: resolver
        app.dependency_overrides[get_token_service] = lambda: token_service
        app.dependency_overrides[get_user_tenant_index_repository] = lambda: index_repo

        tokens = await token_service.issue_token_pair(
            user_id=user_id,
            tenant_id=None,
            org_id=None,
            role=None,
            fingerprint=build_test_fingerprint(),
        )

        try:
            transport = httpx.ASGITransport(app=app)
            async with httpx.AsyncClient(
                transport=transport,
                base_url="http://test",
                cookies={"insynchire_access": tokens.access_token},
            ) as client:
                res = await client.get("/tenant/workspaces")
                assert res.status_code == 200, res.text
                workspaces = res.json()
                assert len(workspaces) == 2

                acme_ws = next((w for w in workspaces if w["subdomain"] == "acme"), None)
                assert acme_ws is not None
                assert acme_ws["company_name"] == "Acme Corp"
                assert acme_ws["role"] == "company_admin"
                assert acme_ws["status"] == "ACTIVE"
                assert acme_ws["tenant_id"] == str(tenant_1.tenant_id)

                stark_ws = next((w for w in workspaces if w["subdomain"] == "stark"), None)
                assert stark_ws is not None
                assert stark_ws["company_name"] == "Stark Industries"
                assert stark_ws["role"] == "interviewer"
                assert stark_ws["status"] == "ACTIVE"
                assert stark_ws["tenant_id"] == str(tenant_2.tenant_id)
        finally:
            app.dependency_overrides.clear()
            await engine.dispose()

    asyncio.run(_run())


def test_workspaces_empty_list_for_candidate():
    async def _run():
        engine = build_global_test_engine()
        async with engine.begin() as conn:
            await conn.run_sync(GlobalBase.metadata.create_all)
        session_factory = make_session_factory(engine)
        crypto = build_test_crypto()

        candidate_id = uuid.uuid4()
        index_repo = UserTenantIndexRepository(session_factory)

        redis = build_fake_redis()
        token_service = _build_token_service(redis)
        auth_dependency.configure(token_service)

        resolver = TenantResolver(global_session_factory=session_factory, crypto=crypto)

        app.dependency_overrides[get_tenant_resolver] = lambda: resolver
        app.dependency_overrides[get_token_service] = lambda: token_service
        app.dependency_overrides[get_user_tenant_index_repository] = lambda: index_repo

        tokens = await token_service.issue_token_pair(
            user_id=candidate_id,
            tenant_id=None,
            org_id=None,
            role=None,
            fingerprint=build_test_fingerprint(),
        )

        try:
            transport = httpx.ASGITransport(app=app)
            async with httpx.AsyncClient(
                transport=transport,
                base_url="http://test",
                cookies={"insynchire_access": tokens.access_token},
            ) as client:
                res = await client.get("/tenant/workspaces")
                assert res.status_code == 200, res.text
                workspaces = res.json()
                assert workspaces == []
        finally:
            app.dependency_overrides.clear()
            await engine.dispose()

    asyncio.run(_run())


def test_workspaces_no_cookie_401():
    async def _run():
        engine = build_global_test_engine()
        session_factory = make_session_factory(engine)
        crypto = build_test_crypto()
        index_repo = UserTenantIndexRepository(session_factory)

        redis = build_fake_redis()
        token_service = _build_token_service(redis)
        auth_dependency.configure(token_service)

        resolver = TenantResolver(global_session_factory=session_factory, crypto=crypto)

        app.dependency_overrides[get_tenant_resolver] = lambda: resolver
        app.dependency_overrides[get_token_service] = lambda: token_service
        app.dependency_overrides[get_user_tenant_index_repository] = lambda: index_repo

        try:
            transport = httpx.ASGITransport(app=app)
            async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
                res = await client.get("/tenant/workspaces")
                assert res.status_code == 401
                assert "Not authenticated" in res.text
        finally:
            app.dependency_overrides.clear()
            await engine.dispose()

    asyncio.run(_run())


def test_provisioning_and_invite_acceptance_writes_to_index():
    async def _run():
        engine = build_global_test_engine()
        async with engine.begin() as conn:
            await conn.run_sync(GlobalBase.metadata.create_all)
        session_factory = make_session_factory(engine)
        crypto = build_test_crypto()

        admin_id = uuid.uuid4()
        tenant = await seed_active_tenant(
            session_factory,
            crypto,
            subdomain="globex",
            company_name="Globex Corp",
            company_domain="globex.com",
            created_by_user_id=admin_id,
        )

        resolver = TenantResolver(global_session_factory=session_factory, crypto=crypto)
        from tenant_service.repositories import GlobalTenantRepository, InviteRepository
        from tenant_service.services import InviteAcceptanceService, TenantProvisioningConsumerService
        from insynchire_events.schemas import TenantCreatedEvent
        from datetime import datetime, timedelta, timezone

        global_tenant_repo = GlobalTenantRepository(session_factory)
        index_repo = UserTenantIndexRepository(session_factory)

        # 1. Test provisioning consumer updates user_tenant_index
        provisioning_svc = TenantProvisioningConsumerService(
            tenant_resolver=resolver,
            global_tenant_repository=global_tenant_repo,
            user_tenant_index_repository=index_repo,
        )
        await provisioning_svc.handle_tenant_created(
            TenantCreatedEvent(
                tenant_id=tenant.tenant_id,
                subdomain=tenant.subdomain,
                company_domain=tenant.company_domain,
                plan="growth",
                trace_id=str(uuid.uuid4()),
            )
        )

        # Verify admin workspace is now in user_tenant_index
        admin_workspaces = await index_repo.list_workspaces_for_user(admin_id)
        assert len(admin_workspaces) == 1
        assert admin_workspaces[0]["subdomain"] == "globex"
        assert admin_workspaces[0]["role"] == "company_admin"

        # 2. Test invite acceptance updates user_tenant_index
        invitee_id = uuid.uuid4()
        raw_token = "valid-invite-token-secret"
        import hashlib
        token_hash = hashlib.sha256(raw_token.encode("utf-8")).hexdigest()

        tenant_session, _ = await resolver.get_session_for_tenant_id(tenant.tenant_id)
        try:
            await InviteRepository(tenant_session).create(
                tenant_id=tenant.tenant_id,
                email="dev@globex.com",
                role="recruiter",
                invited_by=admin_id,
                token_hash=token_hash,
                expires_at=datetime.now(timezone.utc) + timedelta(hours=1),
            )
            await tenant_session.commit()
        finally:
            await tenant_session.close()

        tenant_session, _ = await resolver.get_session_for_tenant_id(tenant.tenant_id)
        try:
            acceptance_svc = InviteAcceptanceService(
                user_tenant_index_repository=index_repo,
            )
            await acceptance_svc.accept(
                session=tenant_session,
                invite_token=raw_token,
                accepting_user_id=invitee_id,
            )
        finally:
            await tenant_session.close()

        # Verify invitee workspace is now in user_tenant_index
        invitee_workspaces = await index_repo.list_workspaces_for_user(invitee_id)
        assert len(invitee_workspaces) == 1
        assert invitee_workspaces[0]["subdomain"] == "globex"
        assert invitee_workspaces[0]["role"] == "recruiter"

        await engine.dispose()

    asyncio.run(_run())

