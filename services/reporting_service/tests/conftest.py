# LOCATION: services/reporting_service/tests/conftest.py

"""Shared test fixtures for Reporting Service."""

from __future__ import annotations

import asyncio
import uuid
from typing import AsyncGenerator

import pytest
import httpx
from auth_tokens import TokenService, generate_rsa_keypair_pem, session_fingerprint
from cryptography.fernet import Fernet
from fakeredis.aioredis import FakeRedis
from reporting_service import auth_dependency
from reporting_service.models import ReportingBase
from shared.db import make_engine, make_session_factory
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, async_sessionmaker


def build_test_fingerprint() -> str:
    return session_fingerprint(ip_address="127.0.0.1", user_agent=f"python-httpx/{httpx.__version__}")


@pytest.fixture
def anyio_backend():
    return "asyncio"


def build_test_reporting_engine() -> AsyncEngine:
    return make_engine("sqlite+aiosqlite:///:memory:")


def build_fake_redis() -> FakeRedis:
    return FakeRedis(decode_responses=True)


def build_test_token_service(redis: FakeRedis) -> TokenService:
    priv_pem, pub_pem = generate_rsa_keypair_pem()
    fernet_key = Fernet.generate_key().decode()
    return TokenService(
        private_key_pem=priv_pem,
        public_key_pem=pub_pem,
        fernet_key=fernet_key,
        redis=redis,
    )


async def init_reporting_db(engine: AsyncEngine) -> None:
    async with engine.begin() as conn:
        await conn.run_sync(ReportingBase.metadata.create_all)
