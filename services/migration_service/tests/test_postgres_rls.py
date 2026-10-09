# LOCATION: services/migration_service/tests/test_postgres_rls.py
"""
Integration test for PostgreSQL Row-Level Security (RLS) enforcement.
Re-exported from tests/integration/test_postgres_rls.py for execution from services/migration_service.
"""
import importlib.util
from pathlib import Path

_target = Path(__file__).resolve().parents[3] / "tests" / "integration" / "test_postgres_rls.py"
if _target.exists():
    _spec = importlib.util.spec_from_file_location("test_postgres_rls_integration", _target)
    _mod = importlib.util.module_from_spec(_spec)
    _spec.loader.exec_module(_mod)
    for _k, _v in _mod.__dict__.items():
        if not _k.startswith("__"):
            globals()[_k] = _v
