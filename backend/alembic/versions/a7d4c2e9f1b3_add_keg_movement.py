"""add_keg_movement

Append-only history of keg moves (`keg_movement`): who changed a keg's state or
location, from what to what, and whether it emptied the keg. Also marks which
keg states close the fill a keg holds (seed: "Sucio").

Revision ID: a7d4c2e9f1b3
Revises: e3c8a1f6d054
Create Date: 2026-12-23

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "a7d4c2e9f1b3"
down_revision: Union[str, Sequence[str], None] = "e3c8a1f6d054"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "keg_state",
        sa.Column("closes_fill", sa.Boolean(), nullable=False, server_default=sa.text("false")),
    )
    op.execute("UPDATE keg_state SET closes_fill = true WHERE name = 'Sucio'")

    op.create_table(
        "keg_movement",
        sa.Column("id", sa.BigInteger(), primary_key=True, autoincrement=True),
        sa.Column("keg_id", sa.Integer(), sa.ForeignKey("keg.id"), nullable=False),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("from_state_id", sa.Integer(), sa.ForeignKey("keg_state.id"), nullable=False),
        sa.Column("to_state_id", sa.Integer(), sa.ForeignKey("keg_state.id"), nullable=False),
        sa.Column("from_location_id", sa.Integer(), sa.ForeignKey("keg_location.id"), nullable=False),
        sa.Column("to_location_id", sa.Integer(), sa.ForeignKey("keg_location.id"), nullable=False),
        sa.Column("emptied", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.TIMESTAMP(), nullable=False),
    )
    op.create_index("ix_keg_movement_keg_id", "keg_movement", ["keg_id"])


def downgrade() -> None:
    op.drop_index("ix_keg_movement_keg_id", table_name="keg_movement")
    op.drop_table("keg_movement")
    op.drop_column("keg_state", "closes_fill")
