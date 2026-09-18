# LOCATION: services/reporting_service/reporting_service/auth_dependency.py

"""
Authentication and RBAC dependency for Reporting Service.
Enforces system_admin role on /admin/* endpoints (per Section 4a & PERMISSION_MATRIX).
"""

from __future__ import annotations

from fastapi import Depends, HTTPException, Request, status

from auth_tokens import (
    TokenExpiredError,
    TokenFingerprintMismatchError,
    TokenInvalidError,
    TokenPayload,
    TokenRevokedError,
    TokenService,
    session_fingerprint,
)

ACCESS_COOKIE_NAME = "insynchire_access"

_token_service: TokenService | None = None


def configure(token_service: TokenService) -> None:
    global _token_service
    _token_service = token_service


def _current_fingerprint(request: Request) -> str:
    return session_fingerprint(
        ip_address=request.client.host if request.client else "unknown",
        user_agent=request.headers.get("user-agent", "unknown"),
    )


async def get_current_identity(request: Request) -> TokenPayload:
    if _token_service is None:
        raise RuntimeError("auth_dependency.configure() was never called at startup")

    token = request.cookies.get(ACCESS_COOKIE_NAME)
    if not token:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not authenticated")
    try:
        return await _token_service.decode_and_verify(
            token, expected_type="access", current_fingerprint=_current_fingerprint(request)
        )
    except TokenExpiredError as exc:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Session expired, please log in again") from exc
    except TokenFingerprintMismatchError as exc:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Session verification failed, please log in again") from exc
    except TokenRevokedError as exc:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Session has been revoked") from exc
    except TokenInvalidError as exc:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid session") from exc


async def enforce_system_admin(
    request: Request, identity: TokenPayload = Depends(get_current_identity)
) -> TokenPayload:
    """Enforces that the authenticated user carries role='system_admin'."""
    if identity.role != "system_admin":
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            f"Role '{identity.role}' is not permitted to access system admin endpoints (system_admin only)",
        )
    return identity
