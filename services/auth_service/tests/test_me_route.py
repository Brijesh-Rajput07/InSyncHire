# LOCATION: services/auth_service/tests/test_me_route.py

"""
Tests for GET /auth/me route (PROMPT_B1).
Tests candidate, tenant-scoped user, missing cookie (401),
and session fingerprint mismatch (401).
"""

from __future__ import annotations

import asyncio
import uuid

import httpx
import pytest
from cryptography.fernet import Fernet

from auth_service.dependencies import get_global_session, get_token_service
from auth_service.main import app
from auth_service.models import GlobalBase, GlobalUser
from auth_service.services.token_service import TokenService, generate_rsa_keypair_pem, session_fingerprint
from shared.db import make_session_factory

from .conftest import build_fake_redis, build_test_engine


def test_auth_me_candidate_success():
    async def _run():
        engine = build_test_engine()
        async with engine.begin() as conn:
            await conn.run_sync(GlobalBase.metadata.create_all)
        session_factory = make_session_factory(engine)

        user_id = uuid.uuid4()
        user_email = "candidate@example.com"
        user_name = "Alice Candidate"

        async with session_factory() as session:
            user = GlobalUser(
                user_id=user_id,
                email=user_email,
                password_hash="mock_hash",
                full_name=user_name,
                is_active=True,
                is_email_verified=True,
                account_type="candidate",
            )
            session.add(user)
            await session.commit()

        redis = build_fake_redis()
        private_pem, public_pem = generate_rsa_keypair_pem()
        token_service = TokenService(
            private_key_pem=private_pem,
            public_key_pem=public_pem,
            fernet_key=Fernet.generate_key().decode(),
            redis=redis,
        )

        test_ip = "127.0.0.1"
        test_ua = "TestClient/1.0"
        fp = session_fingerprint(test_ip, test_ua)

        tokens = await token_service.issue_token_pair(
            user_id=user_id,
            tenant_id=None,
            org_id=None,
            role=None,
            fingerprint=fp,
        )

        async def override_global_session():
            async with session_factory() as session:
                yield session

        app.dependency_overrides[get_global_session] = override_global_session
        app.dependency_overrides[get_token_service] = lambda: token_service

        try:
            transport = httpx.ASGITransport(app=app, client=(test_ip, 12345))
            async with httpx.AsyncClient(
                transport=transport,
                base_url="http://test",
                headers={"user-agent": test_ua},
                cookies={"insynchire_access": tokens.access_token},
            ) as client:
                res = await client.get("/auth/me")
                assert res.status_code == 200, res.text
                data = res.json()
                assert data["user_id"] == str(user_id)
                assert data["email"] == user_email
                assert data["full_name"] == user_name
                assert data["account_type"] == "candidate"
                assert data["is_email_verified"] is True
                assert data["tenant_id"] is None
                assert data["org_id"] is None
                assert data["role"] is None
        finally:
            app.dependency_overrides.clear()
            await engine.dispose()

    asyncio.run(_run())


def test_auth_me_tenant_scoped_success():
    async def _run():
        engine = build_test_engine()
        async with engine.begin() as conn:
            await conn.run_sync(GlobalBase.metadata.create_all)
        session_factory = make_session_factory(engine)

        user_id = uuid.uuid4()
        tenant_id = uuid.uuid4()
        org_id = uuid.uuid4()
        user_email = "admin@acme.com"
        user_name = "Bob Admin"

        async with session_factory() as session:
            user = GlobalUser(
                user_id=user_id,
                email=user_email,
                password_hash="mock_hash",
                full_name=user_name,
                is_active=True,
                is_email_verified=True,
                account_type="company_user",
            )
            session.add(user)
            await session.commit()

        redis = build_fake_redis()
        private_pem, public_pem = generate_rsa_keypair_pem()
        token_service = TokenService(
            private_key_pem=private_pem,
            public_key_pem=public_pem,
            fernet_key=Fernet.generate_key().decode(),
            redis=redis,
        )

        test_ip = "127.0.0.1"
        test_ua = "TestClient/1.0"
        fp = session_fingerprint(test_ip, test_ua)

        tokens = await token_service.issue_token_pair(
            user_id=user_id,
            tenant_id=tenant_id,
            org_id=org_id,
            role="company_admin",
            fingerprint=fp,
        )

        async def override_global_session():
            async with session_factory() as session:
                yield session

        app.dependency_overrides[get_global_session] = override_global_session
        app.dependency_overrides[get_token_service] = lambda: token_service

        try:
            transport = httpx.ASGITransport(app=app, client=(test_ip, 12345))
            async with httpx.AsyncClient(
                transport=transport,
                base_url="http://test",
                headers={"user-agent": test_ua},
                cookies={"insynchire_access": tokens.access_token},
            ) as client:
                res = await client.get("/auth/me")
                assert res.status_code == 200, res.text
                data = res.json()
                assert data["user_id"] == str(user_id)
                assert data["email"] == user_email
                assert data["full_name"] == user_name
                assert data["account_type"] == "company_user"
                assert data["is_email_verified"] is True
                assert data["tenant_id"] == str(tenant_id)
                assert data["org_id"] == str(org_id)
                assert data["role"] == "company_admin"
        finally:
            app.dependency_overrides.clear()
            await engine.dispose()

    asyncio.run(_run())


def test_auth_me_no_cookie_401():
    async def _run():
        engine = build_test_engine()
        session_factory = make_session_factory(engine)
        redis = build_fake_redis()
        private_pem, public_pem = generate_rsa_keypair_pem()
        token_service = TokenService(
            private_key_pem=private_pem,
            public_key_pem=public_pem,
            fernet_key=Fernet.generate_key().decode(),
            redis=redis,
        )

        async def override_global_session():
            async with session_factory() as session:
                yield session

        app.dependency_overrides[get_global_session] = override_global_session
        app.dependency_overrides[get_token_service] = lambda: token_service

        try:
            transport = httpx.ASGITransport(app=app)
            async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
                res = await client.get("/auth/me")
                assert res.status_code == 401
                assert "Not authenticated" in res.text
        finally:
            app.dependency_overrides.clear()
            await engine.dispose()

    asyncio.run(_run())


def test_auth_me_fingerprint_mismatch_401():
    async def _run():
        engine = build_test_engine()
        async with engine.begin() as conn:
            await conn.run_sync(GlobalBase.metadata.create_all)
        session_factory = make_session_factory(engine)

        user_id = uuid.uuid4()
        async with session_factory() as session:
            user = GlobalUser(
                user_id=user_id,
                email="victim@example.com",
                password_hash="mock_hash",
                full_name="Victim User",
                is_active=True,
                is_email_verified=True,
                account_type="candidate",
            )
            session.add(user)
            await session.commit()

        redis = build_fake_redis()
        private_pem, public_pem = generate_rsa_keypair_pem()
        token_service = TokenService(
            private_key_pem=private_pem,
            public_key_pem=public_pem,
            fernet_key=Fernet.generate_key().decode(),
            redis=redis,
        )

        # Token created for IP 1.2.3.4 with UserAgent VictimBrowser
        original_fp = session_fingerprint("1.2.3.4", "VictimBrowser/1.0")
        tokens = await token_service.issue_token_pair(
            user_id=user_id,
            tenant_id=None,
            org_id=None,
            role=None,
            fingerprint=original_fp,
        )

        async def override_global_session():
            async with session_factory() as session:
                yield session

        app.dependency_overrides[get_global_session] = override_global_session
        app.dependency_overrides[get_token_service] = lambda: token_service

        try:
            # Attacker presents token from a different IP and UA
            attacker_ip = "9.9.9.9"
            attacker_ua = "AttackerBrowser/2.0"
            transport = httpx.ASGITransport(app=app, client=(attacker_ip, 54321))
            async with httpx.AsyncClient(
                transport=transport,
                base_url="http://test",
                headers={"user-agent": attacker_ua},
                cookies={"insynchire_access": tokens.access_token},
            ) as client:
                res = await client.get("/auth/me")
                assert res.status_code == 401
                assert "Session verification failed" in res.text

            # Even if the legitimate user retries with their original fingerprint now,
            # decode_and_verify revoked the token in Redis immediately upon the mismatch attempt!
            with pytest.raises(Exception):
                await token_service.decode_and_verify(
                    tokens.access_token,
                    expected_type="access",
                    current_fingerprint=original_fp,
                )
        finally:
            app.dependency_overrides.clear()
            await engine.dispose()

    asyncio.run(_run())
