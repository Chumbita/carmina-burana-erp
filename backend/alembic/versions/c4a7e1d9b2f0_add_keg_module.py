"""add_keg_module

Barrels module tables. Initial catalog rows are inserted here so every
environment starts with them (CAR-38); the client can edit them afterwards.

Revision ID: c4a7e1d9b2f0
Revises: 9f8e7d6c5b4a
Create Date: 2026-12-04

"""
from datetime import datetime, timezone
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "c4a7e1d9b2f0"
down_revision: Union[str, Sequence[str], None] = "9f8e7d6c5b4a"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _catalog_table(name: str, *extra: sa.Column) -> sa.Table:
    return op.create_table(
        name,
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("name", sa.String(length=60), nullable=False, unique=True),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("created_at", sa.TIMESTAMP(), nullable=False),
        sa.Column("updated_at", sa.TIMESTAMP(), nullable=True),
        sa.Column("deleted_at", sa.TIMESTAMP(), nullable=True),
        *extra,
    )


def upgrade() -> None:
    now = datetime.now(timezone.utc).replace(tzinfo=None)

    states = _catalog_table("keg_state")
    locations = _catalog_table(
        "keg_location",
        sa.Column("kind", sa.String(length=10), nullable=False, server_default="own"),
    )
    capacities = _catalog_table(
        "keg_capacity",
        sa.Column("liters", sa.Numeric(6, 2), nullable=False, unique=True),
    )

    # Order matters: the first active row is the default when filling kegs.
    op.bulk_insert(states, [
        {"name": name, "created_at": now}
        for name in ("Embarrilado", "En tránsito", "Sucio", "Sanitizado", "Listo para llenar", "En cliente")
    ])
    op.bulk_insert(locations, [{"name": "Cervecería", "kind": "own", "created_at": now}])
    op.bulk_insert(capacities, [
        {"name": f"{liters} L", "liters": liters, "created_at": now} for liters in (10, 20, 30, 50)
    ])


def downgrade() -> None:
    op.drop_table("keg_capacity")
    op.drop_table("keg_location")
    op.drop_table("keg_state")
