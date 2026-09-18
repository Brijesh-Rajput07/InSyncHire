# LOCATION: services/reporting_service/reporting_service/dependencies.py

"""FastAPI dependency providers for Reporting Service."""

from __future__ import annotations

from typing import AsyncGenerator

from auth_tokens import TokenService, generate_rsa_keypair_pem
from redis.asyncio import Redis, from_url
from shared.db import make_engine, make_session_factory
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from . import auth_dependency
from .config import get_config
from .consumer import ReportingConsumer

_config = get_config()

_reporting_engine = make_engine(_config.reporting_db_dsn)
_reporting_session_factory = make_session_factory(_reporting_engine)

_redis: Redis = from_url(_config.redis_url, decode_responses=True)

_fallback_private_pem, _fallback_public_pem = generate_rsa_keypair_pem()
_fallback_fernet_key: str | None = None


def _get_fernet_key() -> str:
    global _fallback_fernet_key
    if _config.token_payload_encryption_key:
        return _config.token_payload_encryption_key
    if _fallback_fernet_key is None:
        from cryptography.fernet import Fernet

        _fallback_fernet_key = Fernet.generate_key().decode()
    return _fallback_fernet_key


_token_service = TokenService(
    private_key_pem=_config.jwt_private_key_pem or _fallback_private_pem,
    public_key_pem=_config.jwt_public_key_pem or _fallback_public_pem,
    fernet_key=_get_fernet_key(),
    redis=_redis,
)

auth_dependency.configure(_token_service)


def get_token_service() -> TokenService:
    return _token_service


def get_reporting_session_factory() -> async_sessionmaker[AsyncSession]:
    return _reporting_session_factory


async def get_reporting_session() -> AsyncGenerator[AsyncSession, None]:
    async with _reporting_session_factory() as session:
        yield session


def get_reporting_consumer() -> ReportingConsumer:
    return ReportingConsumer(_reporting_session_factory)
