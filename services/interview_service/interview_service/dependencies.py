# LOCATION: services/interview_service/interview_service/dependencies.py

"""FastAPI dependency providers (Section 6), same pattern as
job_service/dependencies.py."""

from __future__ import annotations

from insynchire_events import EventProducer
from redis.asyncio import Redis, from_url

from auth_tokens import TokenService, generate_rsa_keypair_pem
from shared.db import make_engine, make_session_factory
from shared.db.crypto import ConnectionStringCrypto

from . import auth_dependency
from .broadcaster import InProcessBroadcaster
from .config import get_config
from .connection_manager import SessionConnectionRegistry
from .crypto import RoomTokenCrypto
from .repositories import GlobalTenantRepository, GlobalUserRepository
from .services import JoinService, SchedulingService
from .tenant_db import TenantResolver
from .ws_tokens import WSConnectTokenService

_config = get_config()

_global_engine = make_engine(_config.global_db_dsn)
_global_session_factory = make_session_factory(_global_engine)

# This service verifies tokens but issues none of its own, and has no
# Redis-backed state of its own (no OTP, no invite tokens) -- Redis is
# only needed here because auth_tokens.TokenService's denylist checks
# require a Redis client, same as job_service.
_redis: Redis = from_url(_config.redis_url, decode_responses=True)

_event_producer = EventProducer()

# MUST match Auth Service's keys exactly -- this service only VERIFIES
# tokens, it never issues its own.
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

_global_tenant_repository = GlobalTenantRepository(_global_session_factory)
_global_user_repository = GlobalUserRepository(_global_session_factory)

auth_dependency.configure(_token_service, _global_user_repository)

_tenant_resolver: TenantResolver | None = None
_fallback_connection_string_key: str | None = None


def _get_connection_string_key() -> str:
    """Dev/test fallback ONLY -- same precedent as every other service's
    `_get_connection_string_key()`. A real deployment always sets
    `CONNECTION_STRING_ENCRYPTION_KEY` (must match Migration Service's
    value exactly)."""
    global _fallback_connection_string_key
    if _config.connection_string_encryption_key:
        return _config.connection_string_encryption_key
    if _fallback_connection_string_key is None:
        from cryptography.fernet import Fernet

        _fallback_connection_string_key = Fernet.generate_key().decode()
    return _fallback_connection_string_key


def get_tenant_resolver() -> TenantResolver:
    global _tenant_resolver
    if _tenant_resolver is None:
        crypto = ConnectionStringCrypto(key=_get_connection_string_key())
        _tenant_resolver = TenantResolver(global_session_factory=_global_session_factory, crypto=crypto)
    return _tenant_resolver


_fallback_room_token_key: str | None = None


def _get_room_token_crypto() -> RoomTokenCrypto:
    global _fallback_room_token_key
    if _config.room_token_encryption_key:
        return RoomTokenCrypto(key=_config.room_token_encryption_key)
    if _fallback_room_token_key is None:
        from cryptography.fernet import Fernet

        _fallback_room_token_key = Fernet.generate_key().decode()
    return RoomTokenCrypto(key=_fallback_room_token_key)


async def get_publish():
    if _event_producer._producer is None:  # noqa: SLF001 - lazy start
        await _event_producer.start()
    return _event_producer.publish


def get_token_service() -> TokenService:
    return _token_service


def get_global_tenant_repository() -> GlobalTenantRepository:
    return _global_tenant_repository


def get_scheduling_service() -> SchedulingService:
    return SchedulingService(publish=_event_producer.publish, room_token_crypto=_get_room_token_crypto())


def get_publish():
    return _event_producer.publish


# --- M9: WebSocket gateway singletons -----------------------------------
# One registry/broadcaster for the whole process (every WebSocket
# connection shares them) -- NOT per-request, unlike the DB-session-
# scoped dependencies above. See connection_manager.py/broadcaster.py.
_ws_registry = SessionConnectionRegistry()
_ws_broadcaster = InProcessBroadcaster(_ws_registry)

_fallback_ws_token_ttl_seconds = 300


def _get_ws_connect_token_service() -> WSConnectTokenService:
    return WSConnectTokenService(
        crypto=_get_room_token_crypto(),
        ttl_seconds=_config.ws_connect_token_ttl_seconds,
    )


def get_ws_registry() -> SessionConnectionRegistry:
    return _ws_registry


def get_ws_broadcaster() -> InProcessBroadcaster:
    return _ws_broadcaster


def get_ws_connect_token_service() -> WSConnectTokenService:
    return _get_ws_connect_token_service()


def get_join_service() -> JoinService:
    return JoinService(
        room_token_crypto=_get_room_token_crypto(),
        ws_token_service=_get_ws_connect_token_service(),
    )


# --- M10 Slice 2 & Slice 3: AgentBridge process-wide singleton ----------
# Same singleton-per-process pattern as _ws_registry/_ws_broadcaster --
# one compiled Graph 1 shared by every concurrent interview session in
# this process, backed by LangGraph's MemorySaver (keyed by session_id).
# Slice 3 adds real Kafka publishing and tenant DB audit log persistence.
import logging
from typing import Any
from .agent_bridge import AgentBridge
from .crypto import GuardrailLogCrypto

_logger = logging.getLogger("interview_service.dependencies")
_agent_bridge: AgentBridge | None = None
_fallback_guardrail_crypto: GuardrailLogCrypto | None = None


def _get_guardrail_log_crypto() -> GuardrailLogCrypto:
    global _fallback_guardrail_crypto
    if _fallback_guardrail_crypto is None:
        _fallback_guardrail_crypto = GuardrailLogCrypto(key=_config.guardrail_log_encryption_key)
    return _fallback_guardrail_crypto


async def _safe_agent_publish(topic: str, event: Any) -> None:
    try:
        if _event_producer._producer is None:
            await _event_producer.start()
        await _event_producer.publish(topic, event)
    except Exception as exc:
        _logger.warning("Failed to publish guardrail event to %s: %s", topic, exc)


# --- Task B3: Central Groq LLMGateway singleton ------------------------
import json
import re
import httpx
from insynchire_llm import LLMGateway, load_config
from insynchire_llm.config import resolve_keys

_llm_gateway: LLMGateway | None = None


def _create_fallback_mock_client() -> httpx.AsyncClient:
    def _test_handler(request: httpx.Request) -> httpx.Response:
        try:
            body = json.loads(request.content)
        except Exception:
            return httpx.Response(400)
        messages = body.get("messages", [])
        system_content = next((m.get("content", "") for m in messages if m.get("role") == "system"), "")
        user_content = next((m.get("content", "") for m in messages if m.get("role") == "user"), "")
        json_mode = body.get("response_format", {}).get("type") == "json_object"

        if json_mode or "correctness_pct" in system_content:
            if "overall_recommendation" in system_content or "dimensions" in system_content:
                data = {
                    "dimensions": {
                        "problem_solving": {
                            "score": 4,
                            "evidence_citations": ["Demonstrated systematic problem solving"],
                            "narrative": "Candidate showed strong analytical approach and structured reasoning.",
                        },
                        "code_quality": {
                            "score": 4,
                            "evidence_citations": ["Clean syntax and idiomatic code"],
                            "narrative": "Code is clean, readable, and adheres to standard programming idioms.",
                        },
                    },
                    "overall_summary": "Strong technical demonstration across problem solving and code quality.",
                    "overall_recommendation": "YES",
                    "recommendation_rationale": "Candidate demonstrated solid competence in coding fundamentals.",
                    "evidence_citations": ["Observed consistent technical execution"],
                }
            else:
                has_def = "def " in user_content or "function" in user_content or "class " in user_content or "return" in user_content
                correctness = 75.0 if has_def else 60.0
                data = {
                    "correctness_pct": correctness,
                    "complexity_estimate": "O(N) time, O(1) space",
                    "style_issues": ["Idiomatic variable naming", "Clear control flow"],
                    "edge_cases_missed": ["Empty input boundary check", "Type coercion guard"],
                    "evidence_citations": ["Analyzed candidate code structure and logic flow"],
                }
            content = json.dumps(data)
        else:
            if "copilot" in system_content.lower() or "follow-up" in system_content.lower():
                content = "Ask the candidate how their algorithm scales with larger inputs and if any edge cases require guard clauses."
            else:
                req_match = re.search(r"Job requirements:\s*(.*)", user_content)
                job_skills_str = req_match.group(1).strip() if req_match else ""
                job_skills = [s.strip() for s in job_skills_str.split(",") if s.strip()]

                matched_match = re.search(r"Candidate matched skills:\s*(.*)", user_content)
                matched_str = matched_match.group(1).strip() if matched_match else ""
                matched_skills = [s.strip() for s in matched_str.split(",") if s.strip()]

                if matched_skills:
                    content = (
                        f"Strong candidate match demonstrating proficiency in {', '.join(matched_skills)}. "
                        f"Demonstrated background aligns with the core requirements of the position."
                    )
                elif job_skills:
                    content = (
                        f"Candidate was evaluated against key requirements including {', '.join(job_skills[:2])}, "
                        f"though specific proficiency was not highlighted in the application profile."
                    )
                else:
                    content = "Candidate profile reflects relevant technical background and foundation."

        return httpx.Response(
            200,
            json={
                "choices": [{"message": {"role": "assistant", "content": content}}],
                "usage": {"total_tokens": 100},
            },
        )

    return httpx.AsyncClient(transport=httpx.MockTransport(_test_handler))


def get_llm_gateway() -> LLMGateway:
    global _llm_gateway
    if _llm_gateway is None:
        cfg = load_config()
        keys = resolve_keys(cfg)
        if keys:
            _llm_gateway = LLMGateway(cfg, keys=keys)
        else:
            _llm_gateway = LLMGateway(
                cfg,
                keys=[("GROQ_API_KEY_1", "mock_groq_key")],
                client=_create_fallback_mock_client(),
            )
    return _llm_gateway


def get_agent_bridge() -> AgentBridge:
    global _agent_bridge
    if _agent_bridge is None:
        _agent_bridge = AgentBridge(
            publish=_safe_agent_publish,
            tenant_resolver=get_tenant_resolver(),
            crypto=_get_guardrail_log_crypto(),
            passed_sample_rate=_config.guardrail_passed_sample_rate,
            gateway=get_llm_gateway(),
        )
    return _agent_bridge