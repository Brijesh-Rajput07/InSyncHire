<!-- LOCATION: docs/backend/PROMPT_B2_1_EVIDENCE_AND_HARDENING.md -->

Build ONLY B2.1. Do not change B2 behavior except where a test below
exposes a bug; if so, fix it and explain.

1. Split the two large B2 tests into focused tests (one rule per test,
   descriptive names). Cover: rounds 0/11/gaps/duplicate names/bad type/
   bad duration; edit rules before and after applications (rename OK,
   duration OK, append OK, remove/reorder/retype 409); backfill; advance
   at each step; advance past final 409; hire only at final round;
   terminal guards for advance/hire/reject; reject records
   rejected_at_round; process_logs row per transition with actor and
   before/after; round_number on schedule must equal current_round and be
   >= 1 (409 otherwise, test current_round 0 explicitly); candidate
   progress payload shape per state (COMPLETED/CURRENT/UPCOMING/
   REJECTED_HERE/HIRED) and absence of notes/ai_rank/evidence; public
   board exposes only {round_number,name,type,duration_minutes};
   PERMISSION_MATRIX entries for advance/hire/reject.
2. RACE: make advance/hire/reject concurrency-safe with a conditional
   update (UPDATE ... WHERE application_id=:id AND current_round=:expected
   AND status NOT IN terminal). Test: two simultaneous advances yield one
   success and one 409, current_round increases by exactly 1.
3. APPENDED ROUND: test a candidate at the old final round after a round
   is appended: hire now returns 409 and advance succeeds.
4. Alembic: print revision ids, `alembic heads` for the tenant chain,
   and run the chain test. Describe the `migrate-all-tenants` command to
   run for existing tenants and run it against your local data.
5. Export OpenAPI JSON for auth, tenant, user_profile, job, interview
   services into docs/backend/openapi/<service>.json (script included,
   `python scripts/export_openapi.py`).
6. Update RUN_GUIDE.md test counts.

Output: exact commands and REAL pasted pytest output for ALL of:
job_service, interview_service, migration_service, shared/permissions,
notification_service, user_profile_service, auth_service,
tenant_service. Then the list of OpenAPI files created. STOP.
