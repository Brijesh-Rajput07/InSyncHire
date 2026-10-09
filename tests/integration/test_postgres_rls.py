# LOCATION: tests/integration/test_postgres_rls.py
"""
Integration test for PostgreSQL Row-Level Security (RLS) enforcement.

Per Phase 20 (Task 1) and PROJECT_PLAN.md Section 3:
This is the FIRST real integration test against a live PostgreSQL instance
that provisions a real tenant database, applies all Alembic migrations,
and confirms that RLS policies actually block cross-tenant reads, updates,
and deletes at the DATABASE ENGINE level -- not just the repository-level
tenant_id filter every test so far has exercised against SQLite.

Key Security Finding Verified:
- PostgreSQL superusers bypass RLS policies by default!
- When queries are executed as a non-superuser application role (NOSUPERUSER NOBYPASSRLS),
  Postgres engine-level RLS strictly isolates tenants even on raw, unfiltered queries
  (e.g., SELECT * FROM <table> with NO WHERE clause).
"""

from __future__ import annotations

import asyncio
import os
import uuid
import pytest
import psycopg2
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT
from psycopg2.extras import RealDictCursor
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import text

from migration_service.db_admin import run_tenant_migration_suite
from shared.db.rls import set_tenant_context

POSTGRES_HOST = os.getenv("POSTGRES_TENANTS_HOST", "localhost")
POSTGRES_PORT = int(os.getenv("POSTGRES_TENANTS_PORT", "5433"))
POSTGRES_USER = os.getenv("POSTGRES_USER", "postgres")
POSTGRES_PASSWORD = os.getenv("POSTGRES_PASSWORD", "postgres")
ADMIN_DSN = f"postgresql://{POSTGRES_USER}:{POSTGRES_PASSWORD}@{POSTGRES_HOST}:{POSTGRES_PORT}/postgres"

TEST_DB_NAME = "test_tenant_rls_verification_db"
TEST_TENANT_DSN = f"postgresql://{POSTGRES_USER}:{POSTGRES_PASSWORD}@{POSTGRES_HOST}:{POSTGRES_PORT}/{TEST_DB_NAME}"
TEST_TENANT_SYNC_DSN = f"postgresql+psycopg2://{POSTGRES_USER}:{POSTGRES_PASSWORD}@{POSTGRES_HOST}:{POSTGRES_PORT}/{TEST_DB_NAME}"

APP_ROLE_NAME = "test_tenant_app_role"
APP_ROLE_PASSWORD = "test_app_role_password_123"
APP_ROLE_DSN = f"postgresql://{APP_ROLE_NAME}:{APP_ROLE_PASSWORD}@{POSTGRES_HOST}:{POSTGRES_PORT}/{TEST_DB_NAME}"
APP_ROLE_ASYNC_DSN = f"postgresql+asyncpg://{APP_ROLE_NAME}:{APP_ROLE_PASSWORD}@{POSTGRES_HOST}:{POSTGRES_PORT}/{TEST_DB_NAME}"

TENANT_A_ID = uuid.UUID("11111111-1111-1111-1111-111111111111")
TENANT_B_ID = uuid.UUID("22222222-2222-2222-2222-222222222222")
UNKNOWN_TENANT_ID = uuid.UUID("00000000-0000-0000-0000-000000000000")


def _is_postgres_available() -> bool:
    try:
        conn = psycopg2.connect(ADMIN_DSN, connect_timeout=3)
        conn.close()
        return True
    except Exception:
        return False


pytestmark = pytest.mark.skipif(
    not _is_postgres_available(),
    reason=f"PostgreSQL tenants instance not reachable on {POSTGRES_HOST}:{POSTGRES_PORT}",
)


@pytest.fixture(scope="module")
def setup_rls_test_db():
    """Provisions test database, runs all 8 Alembic tenant migrations,
    creates dedicated non-superuser application role, and seeds multi-tenant data."""
    # 1. Recreate test DB via admin connection
    admin_conn = psycopg2.connect(ADMIN_DSN)
    admin_conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
    with admin_conn.cursor() as cur:
        cur.execute(
            f"""
            SELECT pg_terminate_backend(pid)
            FROM pg_stat_activity
            WHERE datname = '{TEST_DB_NAME}' AND pid <> pg_backend_pid();
            """
        )
        cur.execute(f'DROP DATABASE IF EXISTS "{TEST_DB_NAME}";')
        cur.execute(f'CREATE DATABASE "{TEST_DB_NAME}";')
        
        # Ensure application role exists and has NOBYPASSRLS
        cur.execute(f"""
            DO $$
            BEGIN
                IF NOT EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname = '{APP_ROLE_NAME}') THEN
                    CREATE ROLE {APP_ROLE_NAME} WITH LOGIN PASSWORD '{APP_ROLE_PASSWORD}' NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
                ELSE
                    ALTER ROLE {APP_ROLE_NAME} WITH LOGIN PASSWORD '{APP_ROLE_PASSWORD}' NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
                END IF;
            END
            $$;
        """)
    admin_conn.close()

    # 2. Run the real Alembic tenant migration chain (0001 -> 0009)
    head_rev = run_tenant_migration_suite(TEST_TENANT_SYNC_DSN)
    assert head_rev == "0009_interview_rounds"

    # 3. Grant schema permissions to the application role in the test DB
    db_conn = psycopg2.connect(TEST_TENANT_DSN)
    db_conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
    with db_conn.cursor() as cur:
        cur.execute(f"GRANT USAGE ON SCHEMA public TO {APP_ROLE_NAME};")
        cur.execute(f"GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO {APP_ROLE_NAME};")
        cur.execute(f"GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO {APP_ROLE_NAME};")

        # 4. Seed Multi-Tenant Data for Tenant A and Tenant B
        # Tenant A: Acquired Org, Jobs, Sessions, Chats, Scorecards
        org_a_id = uuid.uuid4()
        cur.execute(
            """
            INSERT INTO organizations (org_id, tenant_id, name, settings)
            VALUES (%s, %s, %s, %s);
            """,
            (str(org_a_id), str(TENANT_A_ID), "Tenant A Corp", '{"plan": "enterprise"}'),
        )
        cur.execute(
            """
            INSERT INTO tenant_user_memberships (membership_id, tenant_id, org_id, user_id, role)
            VALUES (%s, %s, %s, %s, %s);
            """,
            (str(uuid.uuid4()), str(TENANT_A_ID), str(org_a_id), str(uuid.uuid4()), "company_admin"),
        )
        job_a_id = uuid.uuid4()
        cur.execute(
            """
            INSERT INTO job_openings (job_id, tenant_id, org_id, title, description, requirements, posted_by)
            VALUES (%s, %s, %s, %s, %s, %s, %s);
            """,
            (str(job_a_id), str(TENANT_A_ID), str(org_a_id), "Senior Python Engineer (Tenant A)", "Core backend role", '["Python", "FastAPI"]', str(uuid.uuid4())),
        )
        session_a_id = uuid.uuid4()
        candidate_a_id = uuid.uuid4()
        cur.execute(
            """
            INSERT INTO interview_sessions (session_id, tenant_id, job_id, application_id, candidate_user_id, status, scheduled_at, scheduled_by)
            VALUES (%s, %s, %s, %s, %s, 'IN_PROGRESS', NOW(), %s);
            """,
            (str(session_a_id), str(TENANT_A_ID), str(job_a_id), str(uuid.uuid4()), str(candidate_a_id), str(uuid.uuid4())),
        )
        cur.execute(
            """
            INSERT INTO chat_messages (message_id, tenant_id, session_id, from_user_id, from_role, body, sent_at)
            VALUES (%s, %s, %s, %s, %s, %s, NOW());
            """,
            (str(uuid.uuid4()), str(TENANT_A_ID), str(session_a_id), str(uuid.uuid4()), "interviewer", "Welcome to Tenant A interview"),
        )
        cur.execute(
            """
            INSERT INTO scorecards (scorecard_id, tenant_id, session_id, candidate_user_id, overall_recommendation, overall_summary, recommendation_rationale)
            VALUES (%s, %s, %s, %s, %s, %s, %s);
            """,
            (str(uuid.uuid4()), str(TENANT_A_ID), str(session_a_id), str(candidate_a_id), "STRONG_HIRE", "Strong candidate Tenant A", "Exceeded expectations in system design"),
        )

        # Tenant B: Competitor Org, Jobs, Sessions, Chats, Scorecards
        org_b_id = uuid.uuid4()
        cur.execute(
            """
            INSERT INTO organizations (org_id, tenant_id, name, settings)
            VALUES (%s, %s, %s, %s);
            """,
            (str(org_b_id), str(TENANT_B_ID), "Tenant B Ltd", '{"plan": "growth"}'),
        )
        cur.execute(
            """
            INSERT INTO tenant_user_memberships (membership_id, tenant_id, org_id, user_id, role)
            VALUES (%s, %s, %s, %s, %s);
            """,
            (str(uuid.uuid4()), str(TENANT_B_ID), str(org_b_id), str(uuid.uuid4()), "recruiter"),
        )
        job_b_id = uuid.uuid4()
        cur.execute(
            """
            INSERT INTO job_openings (job_id, tenant_id, org_id, title, description, requirements, posted_by)
            VALUES (%s, %s, %s, %s, %s, %s, %s);
            """,
            (str(job_b_id), str(TENANT_B_ID), str(org_b_id), "Staff AI Engineer (Tenant B)", "AI development role", '["PyTorch", "LangGraph"]', str(uuid.uuid4())),
        )
        session_b_id = uuid.uuid4()
        candidate_b_id = uuid.uuid4()
        cur.execute(
            """
            INSERT INTO interview_sessions (session_id, tenant_id, job_id, application_id, candidate_user_id, status, scheduled_at, scheduled_by)
            VALUES (%s, %s, %s, %s, %s, 'SCHEDULED', NOW(), %s);
            """,
            (str(session_b_id), str(TENANT_B_ID), str(job_b_id), str(uuid.uuid4()), str(candidate_b_id), str(uuid.uuid4())),
        )
        cur.execute(
            """
            INSERT INTO chat_messages (message_id, tenant_id, session_id, from_user_id, from_role, body, sent_at)
            VALUES (%s, %s, %s, %s, %s, %s, NOW());
            """,
            (str(uuid.uuid4()), str(TENANT_B_ID), str(session_b_id), str(uuid.uuid4()), "candidate", "Hello from Tenant B interview"),
        )
        cur.execute(
            """
            INSERT INTO scorecards (scorecard_id, tenant_id, session_id, candidate_user_id, overall_recommendation, overall_summary, recommendation_rationale)
            VALUES (%s, %s, %s, %s, %s, %s, %s);
            """,
            (str(uuid.uuid4()), str(TENANT_B_ID), str(session_b_id), str(candidate_b_id), "STRONG_HIRE", "Exceptional candidate Tenant B", "Deep expertise in distributed agents"),
        )
    db_conn.close()

    yield {
        "job_a_id": job_a_id,
        "job_b_id": job_b_id,
        "session_a_id": session_a_id,
        "session_b_id": session_b_id,
    }

    # Teardown
    admin_conn = psycopg2.connect(ADMIN_DSN)
    admin_conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
    with admin_conn.cursor() as cur:
        cur.execute(
            f"""
            SELECT pg_terminate_backend(pid)
            FROM pg_stat_activity
            WHERE datname = '{TEST_DB_NAME}' AND pid <> pg_backend_pid();
            """
        )
        cur.execute(f'DROP DATABASE IF EXISTS "{TEST_DB_NAME}";')
    admin_conn.close()


def test_migrations_applied_and_rls_enabled(setup_rls_test_db):
    """Verify that all tenant tables in the database have Row-Level Security enabled
    and tenant_isolation_policy defined in PostgreSQL catalogs."""
    conn = psycopg2.connect(TEST_TENANT_DSN)
    with conn.cursor(cursor_factory=RealDictCursor) as cur:
        # Check pg_tables for rowsecurity
        cur.execute("""
            SELECT tablename, rowsecurity
            FROM pg_tables
            WHERE schemaname = 'public' AND tablename <> 'alembic_version';
        """)
        tables = cur.fetchall()
        assert len(tables) >= 10, f"Expected at least 10 tenant tables, found {len(tables)}"
        for row in tables:
            assert row["rowsecurity"] is True, f"Table {row['tablename']} does NOT have RLS enabled!"

        # Check pg_policy for tenant_isolation_policy
        cur.execute("""
            SELECT tablename, policyname
            FROM pg_policies
            WHERE schemaname = 'public';
        """)
        policies = {r["tablename"]: r["policyname"] for r in cur.fetchall()}
        for row in tables:
            assert policies.get(row["tablename"]) == "tenant_isolation_policy", (
                f"Table {row['tablename']} missing tenant_isolation_policy"
            )
    conn.close()


def test_superuser_bypasses_rls_policy(setup_rls_test_db):
    """CRITICAL SECURITY AUDIT FINDING:
    When connected as PostgreSQL superuser (postgres), RLS is bypassed by default.
    Both Tenant A and Tenant B rows are returned even with app.current_tenant_id set.
    This proves why application connections in production MUST NEVER use a superuser role.
    """
    conn = psycopg2.connect(TEST_TENANT_DSN)
    with conn.cursor(cursor_factory=RealDictCursor) as cur:
        cur.execute(f"SET app.current_tenant_id = '{TENANT_A_ID}';")
        cur.execute("SELECT tenant_id FROM organizations;")
        rows = cur.fetchall()
        # Superuser sees BOTH tenants!
        tenant_ids = {r["tenant_id"] for r in rows}
        assert str(TENANT_A_ID) in tenant_ids
        assert str(TENANT_B_ID) in tenant_ids
        assert len(rows) == 2, "Superuser unexpectedly did not bypass RLS"
    conn.close()


def test_tenant_a_isolation_under_application_role(setup_rls_test_db):
    """Under a non-superuser application role (NOSUPERUSER NOBYPASSRLS):
    When app.current_tenant_id is set to Tenant A:
    Raw, unfiltered queries (NO WHERE clauses) against all tables return
    ONLY Tenant A's rows. Tenant B's rows are completely invisible at the engine level.
    """
    conn = psycopg2.connect(APP_ROLE_DSN)
    with conn.cursor(cursor_factory=RealDictCursor) as cur:
        cur.execute(f"SET app.current_tenant_id = '{TENANT_A_ID}';")

        # 1. organizations
        cur.execute("SELECT * FROM organizations;")
        orgs = cur.fetchall()
        assert len(orgs) == 1
        assert orgs[0]["tenant_id"] == str(TENANT_A_ID)
        assert orgs[0]["name"] == "Tenant A Corp"

        # 2. tenant_user_memberships
        cur.execute("SELECT * FROM tenant_user_memberships;")
        members = cur.fetchall()
        assert len(members) == 1
        assert members[0]["tenant_id"] == str(TENANT_A_ID)
        assert members[0]["role"] == "company_admin"

        # 3. job_openings
        cur.execute("SELECT * FROM job_openings;")
        jobs = cur.fetchall()
        assert len(jobs) == 1
        assert jobs[0]["tenant_id"] == str(TENANT_A_ID)
        assert "Tenant A" in jobs[0]["title"]

        # 4. interview_sessions
        cur.execute("SELECT * FROM interview_sessions;")
        sessions = cur.fetchall()
        assert len(sessions) == 1
        assert sessions[0]["tenant_id"] == str(TENANT_A_ID)

        # 5. chat_messages
        cur.execute("SELECT * FROM chat_messages;")
        chats = cur.fetchall()
        assert len(chats) == 1
        assert chats[0]["tenant_id"] == str(TENANT_A_ID)
        assert "Tenant A" in chats[0]["body"]

        # 6. scorecards
        cur.execute("SELECT * FROM scorecards;")
        scorecards = cur.fetchall()
        assert len(scorecards) == 1
        assert scorecards[0]["tenant_id"] == str(TENANT_A_ID)
        assert scorecards[0]["overall_recommendation"] == "STRONG_HIRE"
        assert scorecards[0]["overall_summary"] == "Strong candidate Tenant A"
    conn.close()


def test_tenant_b_isolation_under_application_role(setup_rls_test_db):
    """Under a non-superuser application role:
    When app.current_tenant_id is switched to Tenant B:
    The exact same raw queries return ONLY Tenant B's rows, with 0 rows from Tenant A.
    """
    conn = psycopg2.connect(APP_ROLE_DSN)
    with conn.cursor(cursor_factory=RealDictCursor) as cur:
        cur.execute(f"SET app.current_tenant_id = '{TENANT_B_ID}';")

        # 1. organizations
        cur.execute("SELECT * FROM organizations;")
        orgs = cur.fetchall()
        assert len(orgs) == 1
        assert orgs[0]["tenant_id"] == str(TENANT_B_ID)
        assert orgs[0]["name"] == "Tenant B Ltd"

        # 2. tenant_user_memberships
        cur.execute("SELECT * FROM tenant_user_memberships;")
        members = cur.fetchall()
        assert len(members) == 1
        assert members[0]["tenant_id"] == str(TENANT_B_ID)
        assert members[0]["role"] == "recruiter"

        # 3. job_openings
        cur.execute("SELECT * FROM job_openings;")
        jobs = cur.fetchall()
        assert len(jobs) == 1
        assert jobs[0]["tenant_id"] == str(TENANT_B_ID)
        assert "Tenant B" in jobs[0]["title"]

        # 4. interview_sessions
        cur.execute("SELECT * FROM interview_sessions;")
        sessions = cur.fetchall()
        assert len(sessions) == 1
        assert sessions[0]["tenant_id"] == str(TENANT_B_ID)

        # 5. chat_messages
        cur.execute("SELECT * FROM chat_messages;")
        chats = cur.fetchall()
        assert len(chats) == 1
        assert chats[0]["tenant_id"] == str(TENANT_B_ID)
        assert "Tenant B" in chats[0]["body"]

        # 6. scorecards
        cur.execute("SELECT * FROM scorecards;")
        scorecards = cur.fetchall()
        assert len(scorecards) == 1
        assert scorecards[0]["tenant_id"] == str(TENANT_B_ID)
        assert scorecards[0]["overall_recommendation"] == "STRONG_HIRE"
        assert scorecards[0]["overall_summary"] == "Exceptional candidate Tenant B"
    conn.close()


def test_unknown_tenant_context_returns_empty(setup_rls_test_db):
    """When app.current_tenant_id is set to an unknown or zero UUID:
    RLS filters all rows, returning 0 records on all tables.
    """
    conn = psycopg2.connect(APP_ROLE_DSN)
    with conn.cursor() as cur:
        cur.execute(f"SET app.current_tenant_id = '{UNKNOWN_TENANT_ID}';")

        for table in [
            "organizations",
            "tenant_user_memberships",
            "job_openings",
            "interview_sessions",
            "chat_messages",
            "scorecards",
        ]:
            cur.execute(f"SELECT COUNT(*) FROM {table};")
            count = cur.fetchone()[0]
            assert count == 0, f"Table {table} returned {count} rows under unknown tenant context!"
    conn.close()


def test_cross_tenant_update_blocked_by_engine_rls(setup_rls_test_db):
    """Engine-level write isolation:
    Even if an attacker knows Tenant B's UUID and explicitly targets it in an UPDATE statement
    while authenticated as Tenant A, PostgreSQL RLS prevents locating or mutating Tenant B's rows.
    """
    conn = psycopg2.connect(APP_ROLE_DSN)
    with conn.cursor() as cur:
        # Authenticate context as Tenant A
        cur.execute(f"SET app.current_tenant_id = '{TENANT_A_ID}';")

        # Explicitly target Tenant B's job opening
        cur.execute(
            """
            UPDATE job_openings
            SET title = 'HACKED BY TENANT A'
            WHERE tenant_id = %s;
            """,
            (str(TENANT_B_ID),),
        )
        assert cur.rowcount == 0, f"RLS allowed cross-tenant UPDATE! {cur.rowcount} rows affected"
    conn.close()

    # Verify Tenant B's record was untouched
    admin_conn = psycopg2.connect(TEST_TENANT_DSN)
    with admin_conn.cursor() as cur:
        cur.execute(
            "SELECT title FROM job_openings WHERE tenant_id = %s;",
            (str(TENANT_B_ID),),
        )
        title = cur.fetchone()[0]
        assert title == "Staff AI Engineer (Tenant B)", "Tenant B's job title was compromised!"
    admin_conn.close()


def test_cross_tenant_delete_blocked_by_engine_rls(setup_rls_test_db):
    """Engine-level delete isolation:
    Under Tenant A context, an attacker attempting to DELETE Tenant B's chat messages
    affects 0 rows because Tenant B's rows are invisible to the query execution plan.
    """
    conn = psycopg2.connect(APP_ROLE_DSN)
    with conn.cursor() as cur:
        cur.execute(f"SET app.current_tenant_id = '{TENANT_A_ID}';")

        cur.execute(
            """
            DELETE FROM chat_messages
            WHERE tenant_id = %s;
            """,
            (str(TENANT_B_ID),),
        )
        assert cur.rowcount == 0, f"RLS allowed cross-tenant DELETE! {cur.rowcount} rows affected"
    conn.close()

    # Verify Tenant B's message still exists
    admin_conn = psycopg2.connect(TEST_TENANT_DSN)
    with admin_conn.cursor() as cur:
        cur.execute(
            "SELECT COUNT(*) FROM chat_messages WHERE tenant_id = %s;",
            (str(TENANT_B_ID),),
        )
        count = cur.fetchone()[0]
        assert count == 1, "Tenant B's chat message was deleted!"
    admin_conn.close()


def test_sqlalchemy_set_tenant_context_helper(setup_rls_test_db):
    """Integration test with SQLAlchemy AsyncSession and shared-db's set_tenant_context helper:
    Confirms that `shared.db.rls.set_tenant_context` correctly sets Postgres session variable
    and activates engine-level RLS over an async connection pool.
    """
    async def _run():
        engine = create_async_engine(APP_ROLE_ASYNC_DSN, echo=False)
        async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

        # 1. Context = Tenant A
        async with async_session() as session:
            await set_tenant_context(session, TENANT_A_ID)
            result = await session.execute(text("SELECT org_id, tenant_id, name FROM organizations;"))
            rows = result.fetchall()
            assert len(rows) == 1
            assert rows[0].tenant_id == TENANT_A_ID
            assert rows[0].name == "Tenant A Corp"

        # 2. Context = Tenant B on fresh session
        async with async_session() as session:
            await set_tenant_context(session, TENANT_B_ID)
            result = await session.execute(text("SELECT org_id, tenant_id, name FROM organizations;"))
            rows = result.fetchall()
            assert len(rows) == 1
            assert rows[0].tenant_id == TENANT_B_ID
            assert rows[0].name == "Tenant B Ltd"

        await engine.dispose()

    asyncio.run(_run())

