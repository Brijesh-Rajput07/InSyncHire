#!/bin/sh
set -e

echo "=== InSyncHire Local Dev DB Migration & Init ==="

wait_for_pg() {
    host=$1
    port=$2
    echo "Waiting for PostgreSQL instance at ${host}:${port}..."
    until python -c "import socket; s = socket.socket(); s.connect(('${host}', ${port})); s.close()" 2>/dev/null; do
        sleep 1
    done
    echo "PostgreSQL at ${host}:${port} is ready."
}

wait_for_pg postgres-global 5432
wait_for_pg postgres-users 5432
wait_for_pg postgres-reporting 5432
wait_for_pg postgres-tenants 5432

echo "Running Alembic migrations for insynchire_global..."
python -c "
import psycopg2
conn = psycopg2.connect('postgresql://postgres:postgres@postgres-global:5432/insynchire_global')
conn.autocommit = True
with conn.cursor() as cur:
    cur.execute('CREATE TABLE IF NOT EXISTS alembic_version (version_num VARCHAR(64) NOT NULL PRIMARY KEY);')
    cur.execute('ALTER TABLE alembic_version ALTER COLUMN version_num TYPE VARCHAR(64);')
conn.close()
"
cd /app/services/migration_service
alembic -c alembic_global.ini upgrade head

echo "Running Alembic migrations for users_db..."
python -c "
import psycopg2
conn = psycopg2.connect('postgresql://postgres:postgres@postgres-users:5432/users_db')
conn.autocommit = True
with conn.cursor() as cur:
    cur.execute('CREATE TABLE IF NOT EXISTS alembic_version (version_num VARCHAR(64) NOT NULL PRIMARY KEY);')
    cur.execute('ALTER TABLE alembic_version ALTER COLUMN version_num TYPE VARCHAR(64);')
conn.close()
"
cd /app/services/auth_service
alembic -c alembic_users_db.ini upgrade head

echo "Initializing reporting_db schema..."
cd /app
python -m reporting_service.init_db

echo "=== All Database Migrations and Inits Complete! ==="
