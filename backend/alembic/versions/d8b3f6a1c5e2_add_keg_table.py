"""add_keg_table

One row per physical keg filled from a production lot (CAR-41).

Revision ID: d8b3f6a1c5e2
Revises: c4a7e1d9b2f0
Create Date: 2026-12-04

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "d8b3f6a1c5e2"
down_revision: Union[str, Sequence[str], None] = "c4a7e1d9b2f0"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "keg",
        sa.Column("id", sa.BigInteger(), primary_key=True, autoincrement=True),
        sa.Column("code", sa.String(length=120), nullable=False, unique=True),
        sa.Column("lot_id", sa.BigInteger(), sa.ForeignKey("inventory_lot.id"), nullable=False),
        sa.Column("production_order_id", sa.BigInteger(), sa.ForeignKey("production_order.id"), nullable=False),
        sa.Column("capacity_id", sa.Integer(), sa.ForeignKey("keg_capacity.id"), nullable=False),
        sa.Column("state_id", sa.Integer(), sa.ForeignKey("keg_state.id"), nullable=False),
        sa.Column("location_id", sa.Integer(), sa.ForeignKey("keg_location.id"), nullable=False),
        sa.Column("transfer_date", sa.Date(), nullable=False),
        sa.Column("created_at", sa.TIMESTAMP(), nullable=False),
    )
    op.create_index("ix_keg_lot_id", "keg", ["lot_id"])


def downgrade() -> None:
    op.drop_index("ix_keg_lot_id", table_name="keg")
    op.drop_table("keg")
