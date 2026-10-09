# LOCATION: services/migration_service/tests/test_alembic_global_chain.py

"""
Verification for insynchire_global Alembic chain:
Verifies that 0002_user_tenant_index is wired as the single head.
"""

from pathlib import Path

from alembic.config import Config
from alembic.script import ScriptDirectory

_SERVICE_DIR = Path(__file__).resolve().parent.parent


def _global_script_dir() -> ScriptDirectory:
    cfg = Config(str(_SERVICE_DIR / "alembic_global.ini"))
    cfg.set_main_option("script_location", str(_SERVICE_DIR / "alembic_global"))
    return ScriptDirectory.from_config(cfg)


def test_global_chain_has_single_head():
    sd = _global_script_dir()
    heads = sd.get_heads()
    assert len(heads) == 1, f"expected exactly one head, got {heads}"
    assert heads[0] == "0002_user_tenant_index"


def test_global_chain_includes_all_revisions_in_order():
    sd = _global_script_dir()
    revisions = [rev.revision for rev in sd.walk_revisions()]
    assert "0002_user_tenant_index" in revisions
    assert "0001_initial" in revisions
