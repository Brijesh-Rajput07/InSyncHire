# LOCATION: scripts/export_openapi.py

"""
Export OpenAPI JSON specifications for InSyncHire backend services:
  - auth
  - tenant
  - user_profile
  - job
  - interview

Outputs to: docs/backend/openapi/<service>.json
"""

from __future__ import annotations

import json
from pathlib import Path


def export_openapi() -> list[Path]:
    repo_root = Path(__file__).resolve().parent.parent
    out_dir = repo_root / "docs" / "backend" / "openapi"
    out_dir.mkdir(parents=True, exist_ok=True)

    services = [
        ("auth", "auth_service.main"),
        ("tenant", "tenant_service.main"),
        ("user_profile", "user_profile_service.main"),
        ("job", "job_service.main"),
        ("interview", "interview_service.main"),
    ]

    exported_files: list[Path] = []
    for service_name, module_path in services:
        mod = __import__(module_path, fromlist=["app"])
        app = getattr(mod, "app")
        schema = app.openapi()
        target_path = out_dir / f"{service_name}.json"
        target_path.write_text(json.dumps(schema, indent=2), encoding="utf-8")
        exported_files.append(target_path)
        print(f"Exported {service_name} OpenAPI spec to {target_path} ({len(schema.get('paths', {}))} endpoints)")

    return exported_files


if __name__ == "__main__":
    export_openapi()
