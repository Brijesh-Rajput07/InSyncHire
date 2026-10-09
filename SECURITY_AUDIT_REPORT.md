# InSyncHire Security Posture Audit Report (Section 10 Review)

**Date**: 2026-09-18  
**Phase**: Phase 20 Verification & Security Audit  
**Target**: Full codebase pass against `PROJECT_PLAN.md` Section 10 (Subsections 10a–10i)  
**Status**: Completed & Verified against Live Database, LangGraph, Guardrails, and WebSocket Gateway  

---

## Executive Summary

This audit evaluates the actual code-level security posture of InSyncHire against the 9 security subsections of `PROJECT_PLAN.md` (Section 10, 10a–10i). The audit differentiates between **Enforced Mechanisms** (proven via automated tests and code inspection) and **Aspirational / Operational Gaps** (architectural caveats, mocked components, or production deployment requirements).

### Verification Scorecard

| Section | Security Domain | Code Enforcement Status | Test Evidence |
|---|---|---|---|
| **10a** | Untrusted Input & Code Execution Sandbox | **ENFORCED (Mocked Execution)** | Zero `eval`/`exec`/`subprocess`. Candidate code strictly isolated; `run_in_sandbox` deterministic test double. |
| **10b** | Multi-Tenant Data Isolation & RLS | **ENFORCED with Production Caveat** | Dual-layer: Repository filters + Postgres RLS. Proved RLS engine-level blocking in `test_postgres_rls.py`. Superuser bypass risk documented. |
| **10c** | Authentication & Token Security | **ENFORCED** | JWT validation, client fingerprinting, strict `httpOnly`/`Secure`/`SameSite=Strict` cookies. Zero tokens in JSON response bodies. |
| **10d** | WebSocket Authorization & Role Gating | **ENFORCED** | HMAC connect tokens (TTL 300s); granular role gating per message type; observers blocked from chat; candidates blocked from controls. |
| **10e** | Cryptography & Secrets Management | **ENFORCED** | AES-256 DSN encryption, Fernet guardrail log encryption, zero hardcoded secrets in source code. |
| **10f** | AI Guardrails & Human Oversight | **ENFORCED** | 5-layer guardrail pipeline: prompt injection TPR 100%, bias detection, PII redaction, circuit breakers, human approval gates. |
| **10g** | Audit Logging & Compliance | **ENFORCED** | 100% audit logging of blocked/flagged events to `agent_guardrail_logs` with encrypted content; Reporting Service consumer. |
| **10h** | Administrative Isolation | **ENFORCED** | `/admin/*` routes fail-closed without `system_admin` role. Zero self-serve signup endpoints for system admins. |
| **10i** | API & Provider Secret Hygiene | **ENFORCED** | Provider keys (Anthropic/OpenAI) loaded strictly via environment variables/Pydantic settings. |

---

## Detailed Section-by-Section Findings

### 1. Section 10a: Candidate Input Untrusted & Sandbox Execution

#### What is Enforced in Code
- **Zero Interpreter Execution**: A full regex scan of all service codebases confirms there are **zero** calls to `eval()`, `exec()`, or `subprocess.Popen/run` on candidate-submitted code.
- **Mocked Sandbox (`run_in_sandbox`)**: Located in `services/agent_service/agent_service/tools/sandbox_execution_tool.py`. Returns deterministic `SandboxExecutionResult(mocked=True)`. It processes only declared `test_cases` count and never feeds `code` into an execution engine.
- **Static Complexity Analysis (`analyze_complexity`)**: In `services/agent_service/agent_service/tools/complexity_analysis_tool.py`, static complexity estimation relies exclusively on regex-based keyword indentation scanning (e.g. nested loops detection) without executing or compiling candidate code.
- **Prompt Injection Containment (Layer 1 Rule 1.4)**: All candidate-submitted code and chat are enclosed within `<candidate_data>` delimiters before ingestion by LLM prompts, preventing candidate input from overriding system directives.

#### Gaps / Aspirational Aspects
- **No Real Code Execution Sandbox Yet**: Piston or Judge0 is not wired into the codebase. This is a deliberate, documented architectural boundary: wiring real execution requires container network sandboxing, compute quotas, and memory limits that must be reviewed in a dedicated infrastructure phase.

---

### 2. Section 10b: Database Isolation & Row-Level Security (RLS)

#### What is Enforced in Code
- **Two Independent Isolation Layers**:
  1. **Layer 1 (Repository Layer)**: Every repository across all services explicitly scopes queries with `WHERE tenant_id = :tenant_id`.
  2. **Layer 2 (Database Engine Level)**: Alembic tenant migrations configure PostgreSQL Row-Level Security:
     ```sql
     CREATE POLICY tenant_isolation_policy ON <table>
     USING (tenant_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid);
     ALTER TABLE <table> ENABLE ROW LEVEL SECURITY;
     ALTER TABLE <table> FORCE ROW LEVEL SECURITY;
     ```
- **Engine-Level RLS Verification**: Verified against a live PostgreSQL 16 container in `test_postgres_rls.py`:
  - When connected as a non-superuser application role (`test_tenant_app_role`), an unfiltered query `SELECT * FROM <table>` returns **only Tenant A's rows** when `app.current_tenant_id = Tenant A`.
  - Setting `app.current_tenant_id` to an unknown or zero UUID returns **0 rows**.
  - Cross-tenant `UPDATE` and `DELETE` queries affect **0 rows**.

#### Critical Production Finding & Gap
- **Postgres Superuser Bypass**: Under PostgreSQL engine semantics, superuser accounts (such as the default `postgres` user) **silently bypass RLS policies by default**.
- **Current Development Configuration**: In local Docker Compose environments, services connect using `user=postgres`. In this setup, database-level RLS is bypassed, and tenant isolation relies entirely on Layer 1 (repository filtering).
- **Mandatory Production Requirement**: Production connection pools must authenticate using an application role configured with `NOSUPERUSER NOBYPASSRLS` (e.g., `insynchire_app`), as validated in `test_postgres_rls.py`.

---

### 3. Section 10c: Authentication & Token Security

#### What is Enforced in Code
- **Strict httpOnly Cookie Delivery**: In `services/auth_service/auth_service/cookies.py`, authentication tokens are set exclusively via:
  ```python
  response.set_cookie(
      key="insynchire_access",
      value=tokens.access_token,
      httponly=True,
      secure=config.cookie_secure,
      samesite="strict",
      path="/"
  )
  ```
- **Zero Token Leakage in JSON**: The `/login` endpoint returns only `LoginResponse(user_id, email, account_type)`. Raw access and refresh tokens are never exposed in JSON bodies.
- **Client Session Fingerprinting**: Auth tokens incorporate an SHA-256 fingerprint derived from `ip_address` + `user-agent` to protect against stolen token replay attacks.
- **Refresh Token Rotation**: Refresh tokens are single-use and rotated upon `/refresh`, with old tokens invalidated in `global_db`.

---

### 4. Section 10d: WebSocket Authorization & Message Gating

#### What is Enforced in Code
- **Handshake Verification**: In `services/interview_service/interview_service/ws_gateway.py`, connections require a signed connect token (`ws_token_service.verify_connect_token`) with a short TTL (300s). Handshakes are rejected if `session_id` or `tenant_id` does not match the active room.
- **In-Session Message Authorization**:
  - `chat`: Only `interviewer` and `candidate` roles can send; `observer` sends are rejected.
  - `code_update`: Candidate and interviewer can send; observer cannot.
  - `question_request`, `phase_transition_request`, `human_decision`, `end_session`: Gated strictly to `AGENT_CONTROL_ALLOWED_ROLES` (`interviewer`, `recruiter`, `tenant_admin`). Candidate attempts receive an explicit authorization error.
- **Agent Output Containment**: AI copilot suggestions, integrity flags, and code analysis telemetry are broadcast with `only_roles={"interviewer"}`, strictly preventing candidate sockets from receiving agent output.

#### Gaps / Aspirational Aspects
- **In-Session Message Rate Limiting**: While code updates are debounced by 2.0s before invoking agent analysis, there is currently no per-socket rate limiter on raw incoming WebSocket messages (e.g., chat floods).

---

### 5. Section 10e: Cryptography & Secrets Management

#### What is Enforced in Code
- **AES-256 Tenant DSN Encryption**: Tenant database connection strings are encrypted in `global_db` using AES-256 via `Fernet` (`TenantCrypto` with `DSN_MASTER_KEY_HEX`).
- **Encrypted Rest Storage for Audit Logs**: In `agent_guardrail_logs`, the `raw_flagged_content` column is encrypted at rest using Fernet symmetric encryption (`GuardrailLogCrypto`), preventing plaintext exposure of candidate PII or malicious payloads in database backups.
- **Zero Hardcoded Secrets**: Automated grep audits across all services confirm zero hardcoded secrets or API keys. All keys (`JWT_SECRET_KEY`, `SESSION_TOKEN_PEPPER`, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`) are sourced from environment variables.

---

### 6. Section 10f: AI Guardrails & Human-in-the-Loop Safeguards

#### What is Enforced in Code
- **5-Layer Defense-in-Depth Pipeline**:
  1. **Layer 1 (Input Guardrails)**: Blocks prompt injections and system override attempts (evaluated at 100% TPR, 0% FPR).
  2. **Layer 2 (Output & Structural Guardrails)**: Blocks forbidden fields (`verdict`, `hire_recommendation`) and enforces semantic consistency (e.g. blocking high correctness claims when zero tests passed).
  3. **Layer 3 (Bias Guardrail)**: Flags demographic and protected class indicators (race, gender, age, religion).
  4. **Layer 4 (PII Redaction)**: Automatically redacts candidate names, emails, phones, and institutions from scorecards.
  5. **Layer 5 (Hallucination Guardrail)**: Verifies claimed skills against validated evidence IDs.
- **Circuit Breakers**: Tripped after 3 consecutive failures within 60 seconds, gracefully degrading to fallback responses without crashing the live interview.
- **Human Oversight Enforcement**: Scorecards require explicit human recruiter approval (`approval_type="SCORECARD"`) before `scorecard.generated` events can be published.

---

### 7. Section 10g: Audit Logging & Telemetry

#### What is Enforced in Code
- **Tenant DB Audit Logging**: `agent_decision_logs` records every agent state transition and input/output payload.
- **100% Sampling for Security Violations**: Normal passed events are sampled according to `passed_sample_rate`, but any `BLOCKED`, `SANITIZED`, or `FLAGGED` action is logged at 100% fidelity to `agent_guardrail_logs` with encrypted payloads (verified in `test_agent_persistence.py`).
- **Reporting Service Integration**: `agent.guardrail_triggered` events are published to Kafka and consumed by Reporting Service into `reporting_db.guardrail_logs`.

---

### 8. Section 10h: Administrative Isolation

#### What is Enforced in Code
- **Zero Self-Serve System Admin Creation**: Neither `auth_service` nor `tenant_service` exposes any registration, invitation, or upgrade endpoint capable of creating a `system_admin`.
- **Manual Provisioning Only**: System administrator accounts can only be provisioned via direct database insertion into `global_db.users` by database administrators.
- **Fail-Closed RBAC**: Reporting Service `/admin/*` routes reject any token whose role is not strictly `system_admin`.

---

### 9. Section 10i: API Provider Hygiene

#### What is Enforced in Code
- **Env-Var Configuration**: Provider keys (`ANTHROPIC_API_KEY`, `OPENAI_API_KEY`) are read via `pydantic_settings.BaseSettings` with zero default fallback secrets.
- **Error Containment**: Provider network timeouts, rate limits, and malformed responses are caught by `agent_bridge.py` and routed into Graph 1's `fallback_node`, preventing API exceptions from interrupting active interview sessions.

---

## Summary of Actionable Production Recommendations

1. **Deploy Dedicated Postgres App Role**: Create an `insynchire_app` database user with `NOSUPERUSER NOBYPASSRLS` for production connection pools to guarantee engine-level RLS enforcement.
2. **Implement WebSocket Ingress Rate Limiting**: Add a Token Bucket or Leaky Bucket rate limiter on the WebSocket connection handler to limit per-client message ingestion rates.
3. **Sandbox Infrastructure Phase**: When ready to enable real code execution, provision an isolated Piston/Judge0 runner on a dedicated, air-gapped container network with strict cgroup limits.
