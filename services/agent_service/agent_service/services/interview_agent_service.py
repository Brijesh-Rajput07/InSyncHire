# LOCATION: services/agent_service/agent_service/services/interview_agent_service.py

"""
`InterviewAgentService` -- the entry point for driving Graph 1 (the
interview pipeline graph), mirroring `RankingAgentService`'s shape
(M6) for Graph 2: owns compiling the graph once, and exposes
`handle_trigger()` / `resume_after_human_decision()` so a caller never
touches the compiled graph or its checkpointer directly.

*** NOT YET WIRED TO A LIVE TRIGGER -- Slice 2, not built in this
response (see the continuation prompt's own staging). *** Nothing in
`interview_service`'s WebSocket gateway (`ws_gateway.py`, M9) calls
this yet -- `code_update`/`agent_event` there are still just relay +
persistence, exactly as M9's own README documented. This service is
structurally complete and independently tested (see
`test_interview_graph.py`) so that wiring it into `ws_gateway.py`'s
message handlers in Slice 2 is a matter of calling these two methods
at the right points, not designing new graph behavior.

`thread_id` for the checkpointer is always the interview `session_id`
(string form) -- one persistent interview conversation per session,
matching `interview_service`'s own `session_id`-keyed tables
(`interview_sessions`, `code_snapshots`).
"""

from __future__ import annotations

import uuid
from dataclasses import dataclass
from typing import Any, Awaitable, Callable

from ..graphs.interview_graph import (
    InterviewGraphState,
    Trigger,
    build_interview_graph,
    initial_interview_state,
)
from ..guardrails import GuardrailService
from ..tools import CandidateQuestion
from ..tracing import build_runnable_config


class InterviewRunNotFoundError(Exception):
    def __init__(self, session_id: str):
        super().__init__(f"No interview graph state found for session_id={session_id!r} -- has handle_trigger ever been called for it?")


@dataclass
class InterviewTriggerResult:
    session_id: str
    state: InterviewGraphState
    awaiting_human_approval: bool
    human_approval_type: str | None
    fallback_reason: str | None
    """Non-None whenever this invocation ended at fallback_node --
    caller should surface `interviewer_message` from the corresponding
    guardrail event (Rule 5.1) over the `agent_event` channel, never to
    the candidate."""


class InterviewAgentService:
    def __init__(
        self,
        *,
        guardrail_service: GuardrailService,
        code_analysis_llm_call: Callable[[str], Awaitable[dict[str, Any]]],
        copilot_llm_call: Callable[[str], Awaitable[str]],
        report_synthesis_llm_call: Callable[[str], Awaitable[dict[str, Any]]],
        question_pool_provider: Callable[[InterviewGraphState], list[CandidateQuestion]] | None = None,
    ):
        self._graph = build_interview_graph(
            guardrail_service=guardrail_service,
            code_analysis_llm_call=code_analysis_llm_call,
            copilot_llm_call=copilot_llm_call,
            report_synthesis_llm_call=report_synthesis_llm_call,
            question_pool_provider=question_pool_provider,
        )

    def _config_for(
        self,
        session_id: uuid.UUID | str,
        *,
        tenant_id: uuid.UUID | str | None = None,
        run_name: str | None = None,
        tags: list[str] | None = None,
        metadata: dict[str, Any] | None = None,
    ) -> dict:
        default_tags = ["interview_pipeline", "graph_1"]
        if tags:
            default_tags.extend(tags)
        return build_runnable_config(
            thread_id=session_id,
            run_name=run_name or "interview_graph",
            tags=default_tags,
            metadata=metadata or {"session_id": str(session_id)},
            tenant_id=tenant_id,
        )

    @staticmethod
    def _to_trigger_result(session_id: str, state: dict) -> InterviewTriggerResult:
        return InterviewTriggerResult(
            session_id=session_id,
            state=state,  # type: ignore[arg-type]
            awaiting_human_approval=bool(state.get("awaiting_human_approval")),
            human_approval_type=state.get("human_approval_type"),
            fallback_reason=state.get("fallback_reason"),
        )

    async def handle_trigger(
        self,
        *,
        session_id: uuid.UUID,
        tenant_id: uuid.UUID | None,
        candidate_user_id: uuid.UUID | None,
        interviewer_ids: list[uuid.UUID],
        phase: str,
        trigger: Trigger,
        trigger_payload: dict[str, Any] | None = None,
        current_code: str | None = None,
        current_language: str | None = None,
        last_meaningful_diff: str | None = None,
        current_question: dict | None = None,
        chat_messages: list[Any] | None = None,
    ) -> InterviewTriggerResult:
        """Runs ONE graph invocation for ONE incoming event (Section:
        see `interview_graph.py`'s module docstring for why this is
        one-invocation-per-event, not one long-running call). If this
        is the session's first ever trigger, builds fresh state via
        `initial_interview_state`; otherwise reads the checkpointer's
        existing state and layers this event's fields on top, so
        accumulated fields (`code_analysis_results`, `question_history`,
        `integrity_signals`, ...) are never lost between invocations."""
        config = self._config_for(
            session_id,
            tenant_id=tenant_id,
            run_name=f"interview_graph:{trigger}",
            tags=[f"phase:{phase}", f"trigger:{trigger}"],
            metadata={
                "session_id": str(session_id),
                "tenant_id": str(tenant_id) if tenant_id else None,
                "candidate_user_id": str(candidate_user_id) if candidate_user_id else None,
                "phase": phase,
                "trigger": str(trigger),
            },
        )
        existing = await self._graph.aget_state(config)

        if existing.values:
            state = dict(existing.values)
        else:
            state = dict(
                initial_interview_state(
                    session_id=session_id, tenant_id=tenant_id, candidate_user_id=candidate_user_id,
                    interviewer_ids=interviewer_ids,
                )
            )

        state["phase"] = phase
        state["trigger"] = trigger
        state["trigger_payload"] = trigger_payload or {}
        if current_code is not None:
            state["current_code"] = current_code
        if current_language is not None:
            state["current_language"] = current_language
        if last_meaningful_diff is not None:
            state["last_meaningful_diff"] = last_meaningful_diff
        if current_question is not None:
            state["current_question"] = current_question
        if chat_messages is not None:
            state["chat_messages"] = chat_messages
        elif trigger_payload and "chat_messages" in trigger_payload:
            state["chat_messages"] = trigger_payload["chat_messages"]

        result_state = await self._graph.ainvoke(state, config=config)
        return self._to_trigger_result(str(session_id), result_state)


    async def resume_after_human_decision(
        self, *, session_id: uuid.UUID, decision: str,
    ) -> InterviewTriggerResult:
        """`decision` is one of "APPROVED" | "EDITED" | "REJECTED"
        (question or scorecard approval) or "CONFIRMED" (phase
        transition) -- the caller (Slice 2's WebSocket message handler)
        is responsible for knowing which one applies, since it's the
        one that showed the interviewer the corresponding prompt.
        Raises `InterviewRunNotFoundError` if there's no paused (or any)
        state for this session_id at all."""
        config = self._config_for(
            session_id,
            run_name="interview_graph:resume_decision",
            tags=["resume"],
            metadata={
                "session_id": str(session_id),
                "decision": decision,
            },
        )
        current_state = await self._graph.aget_state(config)
        if not current_state.values:
            raise InterviewRunNotFoundError(str(session_id))

        await self._graph.aupdate_state(config, {"human_decision": decision})
        result_state = await self._graph.ainvoke(None, config=config)
        return self._to_trigger_result(str(session_id), result_state)

    async def get_state(self, session_id: uuid.UUID) -> dict | None:
        """Read-only snapshot -- e.g. for a future 'what's the current
        interview state' HTTP/WS query. Returns None if no invocation
        has ever happened for this session."""
        config = self._config_for(session_id)
        existing = await self._graph.aget_state(config)
        return dict(existing.values) if existing.values else None