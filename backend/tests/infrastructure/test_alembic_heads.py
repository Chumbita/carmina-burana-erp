from pathlib import Path

from alembic.script import ScriptDirectory

ALEMBIC_DIR = Path(__file__).resolve().parents[2] / "alembic"


def test_migrations_have_a_single_head():
    """`alembic upgrade head` (entrypoint.sh) fails when there are several heads."""
    heads = ScriptDirectory(str(ALEMBIC_DIR)).get_heads()

    assert len(heads) == 1, f"Multiple Alembic heads: {heads}"
