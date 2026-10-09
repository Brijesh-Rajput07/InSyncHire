# LOCATION: Dockerfile (repo root)
FROM python:3.11-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    gcc \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# Install third-party Python dependencies
RUN pip install --no-cache-dir \
    "fastapi>=0.115" \
    "uvicorn[standard]>=0.30" \
    "sqlalchemy[asyncio]>=2.0" \
    "asyncpg>=0.29" \
    "psycopg2-binary>=2.9" \
    "bcrypt>=4.1" \
    "alembic>=1.13" \
    "cryptography>=42.0" \
    "pyjwt[crypto]>=2.9" \
    "redis>=5.0" \
    "pydantic[email]>=2.6" \
    "email-validator>=2.1" \
    "dnspython>=2.6" \
    "aiokafka>=0.11" \
    "google-genai>=0.1.0" \
    "langgraph>=0.2" \
    "langchain-core>=0.3" \
    "langsmith>=0.1" \
    "httpx>=0.27" \
    "websockets>=12.0" \
    "python-dotenv>=1.0"

# Copy JWT keys
COPY jwt_private.pem jwt_public.pem /app/keys/

# Copy shared libraries and service code
COPY shared/ /app/shared/
COPY services/ /app/services/
COPY scripts/ /app/scripts/

# Make init script executable
RUN chmod +x /app/scripts/entrypoint_init.sh

# Install internal shared packages in editable mode
RUN pip install --no-cache-dir --no-deps -e /app/shared/insynchire-events \
    && pip install --no-cache-dir --no-deps -e /app/shared/auth-tokens \
    && pip install --no-cache-dir --no-deps -e /app/shared/permissions \
    && pip install --no-cache-dir --no-deps -e /app/shared/shared-db \
    && pip install --no-cache-dir --no-deps -e /app/services/agent_service \
    && pip install --no-cache-dir --no-deps -e /app/services/reporting_service \
    && pip install --no-cache-dir --no-deps -e /app/services/auth_service \
    && pip install --no-cache-dir --no-deps -e /app/services/tenant_service \
    && pip install --no-cache-dir --no-deps -e /app/services/migration_service \
    && pip install --no-cache-dir --no-deps -e /app/services/user_profile_service \
    && pip install --no-cache-dir --no-deps -e /app/services/job_service \
    && pip install --no-cache-dir --no-deps -e /app/services/interview_service \
    && pip install --no-cache-dir --no-deps -e /app/services/notification_service

ENV PYTHONUNBUFFERED=1
ENV PYTHONPATH=/app
