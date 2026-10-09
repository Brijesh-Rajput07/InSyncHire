# LOCATION: services/agent_service/agent_service/tracing.py
"""
LangSmith tracing integration for InSyncHire LangGraph pipelines (Graph 1 & Graph 2).

Provides unified configuration and tracer instantiation for:
- Graph 1 (Interview Pipeline Graph)
- Graph 2 (AI Ranking Agent Graph)

When `LANGCHAIN_TRACING_V2=true` is set (e.g. in docker-compose.yml or .env),
LangChain/LangGraph instruments every node and edge execution. This module
ensures runs carry structured metadata (tenant_id, session_id, job_id, phase,
trigger, trace_id) and searchable tags for production observability and debugging.
"""

from __future__ import annotations

import os
import uuid
from typing import Any


def is_tracing_enabled() -> bool:
    """Check if LangSmith / LangChain tracing is explicitly enabled in environment."""
    val = os.getenv("LANGCHAIN_TRACING_V2", "").strip().lower()
    if val in ("true", "1", "yes", "on"):
        return True
    return os.getenv("LANGSMITH_TRACING", "").strip().lower() in ("true", "1", "yes", "on")


def get_default_project_name() -> str:
    """Return configured LangSmith project name, default 'insynchire'."""
    return os.getenv("LANGCHAIN_PROJECT") or os.getenv("LANGSMITH_PROJECT") or "insynchire"


def get_langsmith_tracer(project_name: str | None = None):
    """Instantiate a LangChainTracer if tracing is enabled, otherwise return None.
    Lazy-imports langchain_core to keep module lightweight.
    """
    if not is_tracing_enabled():
        return None
    try:
        from langchain_core.tracers import LangChainTracer
        return LangChainTracer(project_name=project_name or get_default_project_name())
    except Exception:
        return None


def build_runnable_config(
    *,
    thread_id: str | uuid.UUID,
    run_name: str,
    tags: list[str] | None = None,
    metadata: dict[str, Any] | None = None,
    tenant_id: str | uuid.UUID | None = None,
    callbacks: list[Any] | None = None,
) -> dict[str, Any]:
    """Construct a standardized LangGraph RunnableConfig dictionary.

    Keys:
    - configurable: thread_id for state checkpointing
    - run_name: descriptive name visible in LangSmith UI
    - tags: searchable list of tags (service, graph, phase, tenant)
    - metadata: structured key-values (IDs, timestamps, decisions)
    - callbacks: list of callback handlers including LangChainTracer if enabled
    """
    cleaned_tags = list(tags or [])
    cleaned_metadata = dict(metadata or {})

    # Ensure thread_id string format
    str_thread_id = str(thread_id)
    cleaned_metadata.setdefault("thread_id", str_thread_id)

    # Tenant tag and metadata
    if tenant_id:
        str_tenant = str(tenant_id)
        cleaned_metadata["tenant_id"] = str_tenant
        tenant_tag = f"tenant:{str_tenant}"
        if tenant_tag not in cleaned_tags:
            cleaned_tags.append(tenant_tag)

    config: dict[str, Any] = {
        "configurable": {"thread_id": str_thread_id},
        "run_name": run_name,
        "tags": cleaned_tags,
        "metadata": cleaned_metadata,
    }

    # Attach tracer callback if enabled and not already provided
    active_callbacks = list(callbacks or [])
    tracer = get_langsmith_tracer()
    if tracer is not None and not any(isinstance(cb, type(tracer)) for cb in active_callbacks):
        active_callbacks.append(tracer)

    if active_callbacks:
        config["callbacks"] = active_callbacks

    return config
