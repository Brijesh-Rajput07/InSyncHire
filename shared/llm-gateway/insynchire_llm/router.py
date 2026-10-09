from __future__ import annotations

from collections import defaultdict
from dataclasses import dataclass

from .config import GatewayConfig
from .health import HealthTracker


@dataclass(frozen=True)
class SlotRef:
    key_id: str
    model: str
    tier: int

    @property
    def slot(self) -> tuple[str, str]:
        return (self.key_id, self.model)


class Router:
    """Round robin inside a tier (model x key), tiers in order.
    The very first request of a profile starts at tier 0, slot 0
    ("on target"); later requests rotate. Unavailable slots (cooldown,
    quota, disabled) are skipped, so rotation never wastes an attempt."""

    def __init__(self, cfg: GatewayConfig, key_ids: list[str], health: HealthTracker):
        self._cfg = cfg
        self._key_ids = key_ids
        self._health = health
        self._counters: dict[tuple[str, int], int] = defaultdict(int)

    def plan(self, profile: str, est_tokens: int) -> list[SlotRef]:
        pcfg = self._cfg.profiles[profile]
        plan: list[SlotRef] = []
        for tier_index, models in enumerate(pcfg.tiers):
            slots = [SlotRef(k, m, tier_index) for m in models for k in self._key_ids]
            if not slots:
                continue
            counter = self._counters[(profile, tier_index)]
            self._counters[(profile, tier_index)] = counter + 1
            start = counter % len(slots)
            rotated = slots[start:] + slots[:start]
            plan.extend(s for s in rotated if self._health.is_available(s.slot, est_tokens))
        return plan
