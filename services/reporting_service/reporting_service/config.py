# LOCATION: services/reporting_service/reporting_service/config.py

"""
Env-based configuration for the Reporting Service (M12). All secrets from
environment variables only (Section 10i).

Reporting Service owns `reporting_db` (system admin read DB — Kafka-fed ONLY,
never written directly by other services). It reads `insynchire_global` for
authenticating system_admin tokens.
"""

from __future__ import annotations

import os
from dataclasses import dataclass, field


def _read_file_or_env(env_var_path: str, env_var_inline: str) -> str | None:
    path = os.getenv(env_var_path)
    if path and os.path.exists(path):
        return open(path, "r").read()
    inline = os.getenv(env_var_inline)
    if inline:
        return inline.replace("\\n", "\n")
    return None


@dataclass(frozen=True)
class ReportingServiceConfig:
    reporting_db_dsn: str = os.getenv(
        "REPORTING_DB_DSN",
        "postgresql+asyncpg://postgres:postgres@localhost:5433/insynchire_reporting",
    )
    global_db_dsn: str = os.getenv(
        "GLOBAL_DB_DSN",
        "postgresql+asyncpg://postgres:postgres@localhost:5433/insynchire_global",
    )
    redis_url: str = os.getenv("REDIS_URL", "redis://localhost:6379/0")
    kafka_bootstrap_servers: str = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "localhost:9092")
    kafka_consumer_group: str = os.getenv("KAFKA_CONSUMER_GROUP", "reporting_service_group")

    # MUST match Auth Service's values exactly -- this service only
    # VERIFIES tokens, it never issues its own.
    jwt_private_key_pem: str | None = field(
        default_factory=lambda: _read_file_or_env("JWT_PRIVATE_KEY_PATH", "JWT_PRIVATE_KEY_PEM")
    )
    jwt_public_key_pem: str | None = field(
        default_factory=lambda: _read_file_or_env("JWT_PUBLIC_KEY_PATH", "JWT_PUBLIC_KEY_PEM")
    )
    token_payload_encryption_key: str | None = os.getenv("TOKEN_PAYLOAD_ENCRYPTION_KEY")


_cached: ReportingServiceConfig | None = None


def get_config() -> ReportingServiceConfig:
    global _cached
    if _cached is None:
        _cached = ReportingServiceConfig()
    return _cached
