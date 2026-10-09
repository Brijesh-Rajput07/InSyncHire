<!-- LOCATION: docs/backend/PROMPT_B1_AUTH_ME_AND_WORKSPACES.md -->

Read PROJECT_PLAN.md, Section 1 and Section 13.5, before starting.
Build ONLY B1. Nothing else.

Goal: close frontend blocker G1 and the workspace-picker gap.

1. Auth Service: `GET /auth/me` (cookie-authenticated, fingerprint
   re-validated like every other route). Returns: user_id, email,
   full_name, account_type, is_email_verified, and the token's active
   tenant context (tenant_id, org_id, role) when present. It must work
   for candidates (role null) and for company_users with no tenant
   selected yet. Add to PERMISSION_MATRIX as "*" (any authenticated).
2. Tenant Service: `GET /tenant/workspaces`: lists every tenant the
   caller belongs to (tenant_id, subdomain, company_name, role,
   status). Problem: memberships live in each tenant DB, and there is
   no cross-tenant index. STATE your design choice BEFORE coding. My
   recommendation: a new `user_tenant_index` table in insynchire_global
   (new revision in the global Alembic chain), written by Tenant Service
   when it bootstraps company_admin and when an invite is accepted.
   Follow the FIX-M2 precedent: if Tenant Service must not write global
   tables owned by Migration Service, route the write through an event
   or justify the exception explicitly.
3. Backfill: a one-off script that populates the index for existing
   tenants.
4. Tests in the existing style (SQLite, fakeredis, ASGI transport):
   candidate /auth/me, tenant-scoped /auth/me, no-cookie 401,
   fingerprint mismatch 401, workspaces for multi-tenant user, empty
   list for candidate.

Stop and give me: the design choice, the exact pytest commands, and
real pasted output for auth_service and tenant_service.
