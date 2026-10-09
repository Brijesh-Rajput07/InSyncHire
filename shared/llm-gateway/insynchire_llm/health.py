from __future__ import annotations

import re
import time
from dataclasses import dataclass
from typing import Callable, Mapping

Slot = tuple[str, str]  # (key_id, model)

_DUR = re.compile(r"(\d+(?:\.\d+)?)(ms|h|m|s)")
_MAX_COOLDOWN = 24 * 3600.0


def parse_duration(value: str | None) -> float | None:
    """'2m59.56s' -> 179.56, '7.66s' -> 7.66, '120ms' -> 0.12"""
    if not value:
        return None
    total, found = 0.0, False
    for number, unit in _DUR.findall(value):
        found = True
        n = float(number)
        total += n * {"ms": 0.001, "s": 1, "m": 60, "h": 3600}[unit]
    return total if found else None


def _to_int(value: str | None) -> int | None:
    try:
        return int(float(value)) if value is not None else None
    except ValueError:
        return None


@dataclass
class SlotState:
    blocked_until: float = 0.0
    tokens_remaining: int | None = None
    tokens_reset_at: float = 0.0
    ewma_latency: float | None = None
    consecutive_failures: int = 0
    successes: int = 0
    rate_limited: int = 0


class HealthTracker:
    def __init__(
        self, *, clock: Callable[[], float] = time.monotonic, default_cooldown: float = 30.0,
        failure_threshold: int = 3, failure_cooldown: float = 30.0, token_buffer: int = 200,
    ):
        self._clock = clock
        self._default_cooldown = default_cooldown
        self._failure_threshold = failure_threshold
        self._failure_cooldown = failure_cooldown
        self._token_buffer = token_buffer
        self._state: dict[Slot, SlotState] = {}
        self._disabled_keys: dict[str, float] = {}
        self._disabled_models: dict[str, float] = {}

    def _st(self, slot: Slot) -> SlotState:
        return self._state.setdefault(slot, SlotState())

    def is_available(self, slot: Slot, est_tokens: int = 0) -> bool:
        now = self._clock()
        key_id, model = slot
        if self._disabled_keys.get(key_id, 0) > now or self._disabled_models.get(model, 0) > now:
            return False
        st = self._st(slot)
        if st.blocked_until > now:
            return False
        if (
            st.tokens_remaining is not None
            and st.tokens_reset_at > now
            and st.tokens_remaining < est_tokens + self._token_buffer
        ):
            return False
        return True

    def record_success(self, slot: Slot, latency: float, headers: Mapping[str, str]) -> None:
        now = self._clock()
        st = self._st(slot)
        st.consecutive_failures = 0
        st.successes += 1
        st.ewma_latency = latency if st.ewma_latency is None else 0.7 * st.ewma_latency + 0.3 * latency
        remaining_req = _to_int(headers.get("x-ratelimit-remaining-requests"))
        if remaining_req is not None and remaining_req <= 0:
            wait = parse_duration(headers.get("x-ratelimit-reset-requests")) or self._default_cooldown
            st.blocked_until = now + min(wait, _MAX_COOLDOWN)
        remaining_tok = _to_int(headers.get("x-ratelimit-remaining-tokens"))
        if remaining_tok is not None:
            st.tokens_remaining = remaining_tok
            st.tokens_reset_at = now + (parse_duration(headers.get("x-ratelimit-reset-tokens")) or 60.0)

    def record_rate_limit(self, slot: Slot, retry_after: float | None) -> None:
        st = self._st(slot)
        st.rate_limited += 1
        wait = retry_after if retry_after and retry_after > 0 else self._default_cooldown
        st.blocked_until = self._clock() + min(wait, _MAX_COOLDOWN)

    def record_failure(self, slot: Slot) -> None:
        st = self._st(slot)
        st.consecutive_failures += 1
        if st.consecutive_failures >= self._failure_threshold:
            st.blocked_until = self._clock() + self._failure_cooldown
            st.consecutive_failures = 0

    def disable_key(self, key_id: str, seconds: float = 3600.0) -> None:
        self._disabled_keys[key_id] = self._clock() + seconds

    def disable_model(self, model: str, seconds: float = 3600.0) -> None:
        self._disabled_models[model] = self._clock() + seconds

    def snapshot(self) -> dict:
        now = self._clock()
        return {
            f"{k}|{m}": {
                "available": self.is_available((k, m)),
                "cooldown_s": max(0.0, round(s.blocked_until - now, 1)),
                "successes": s.successes,
                "rate_limited": s.rate_limited,
                "avg_latency_s": None if s.ewma_latency is None else round(s.ewma_latency, 2),
            }
            for (k, m), s in self._state.items()
        }
