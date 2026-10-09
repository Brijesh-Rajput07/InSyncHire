from __future__ import annotations

import json
import os
from dataclasses import dataclass, field
from pathlib import Path


@dataclass(frozen=True)
class ProfileConfig:
    name: str
    # Ordered tiers. Within a tier: round robin across (model x key).
    # Next tier is used only when the current tier has no usable slot.
    tiers: tuple[tuple[str, ...], ...]
    max_tokens: int = 800
    temperature: float = 0.2


@dataclass(frozen=True)
class GatewayConfig:
    base_url: str
    timeout_seconds: float
    max_attempts: int
    key_env_vars: tuple[str, ...]
    profiles: dict[str, ProfileConfig]
    model_options: dict[str, dict] = field(default_factory=dict)
    default_cooldown_seconds: float = 30.0
    failure_threshold: int = 3
    failure_cooldown_seconds: float = 30.0
    max_concurrency_per_slot: int = 4
    token_buffer: int = 200


def _find_default_path() -> Path:
    env = os.getenv("LLM_CONFIG_PATH")
    if env:
        return Path(env)
    here = Path.cwd().resolve()
    for parent in [here, *here.parents]:
        candidate = parent / "config" / "llm.config.json"
        if candidate.exists():
            return candidate
    raise FileNotFoundError("config/llm.config.json not found; set LLM_CONFIG_PATH")


def load_config(path: str | Path | None = None) -> GatewayConfig:
    raw = json.loads(Path(path or _find_default_path()).read_text(encoding="utf-8"))
    profiles = {
        name: ProfileConfig(
            name=name,
            tiers=tuple(tuple(tier) for tier in p["tiers"]),
            max_tokens=int(p.get("max_tokens", 800)),
            temperature=float(p.get("temperature", 0.2)),
        )
        for name, p in raw["profiles"].items()
    }
    return GatewayConfig(
        base_url=raw.get("base_url", "https://api.groq.com/openai/v1"),
        timeout_seconds=float(raw.get("timeout_seconds", 20)),
        max_attempts=int(raw.get("max_attempts", 4)),
        key_env_vars=tuple(raw["key_env_vars"]),
        profiles=profiles,
        model_options=raw.get("model_options", {}),
        default_cooldown_seconds=float(raw.get("default_cooldown_seconds", 30)),
        failure_threshold=int(raw.get("failure_threshold", 3)),
        failure_cooldown_seconds=float(raw.get("failure_cooldown_seconds", 30)),
        max_concurrency_per_slot=int(raw.get("max_concurrency_per_slot", 4)),
        token_buffer=int(raw.get("token_buffer", 200)),
    )


def resolve_keys(cfg: GatewayConfig) -> list[tuple[str, str]]:
    """[(key_id, secret)] where key_id is the env var NAME (safe to log)."""
    keys = []
    for name in cfg.key_env_vars:
        value = os.getenv(name)
        if value:
            keys.append((name, value))
    return keys
