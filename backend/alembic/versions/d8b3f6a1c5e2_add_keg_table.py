"""add_keg_fleet

Fixed keg fleet (`keg`, one row per physical keg with a code for life) and its
fills (`keg_fill`, append-only history of which lot each keg held). Also marks
which keg states allow filling.

Revision ID: d8b3f6a1c5e2
Revises: c4a7e1d9b2f0
Create Date: 2026-12-05

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "d8b3f6a1c5e2"
down_revision: Union[str, Sequence[str], None] = "c4a7e1d9b2f0"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "keg_state",
        sa.Column("is_fillable", sa.Boolean(), nullable=False, server_default=sa.text("false")),
    )
    op.execute("UPDATE keg_state SET is_fillable = true WHERE name = 'Listo para llenar'")

    op.create_table(
        "keg",
        sa.Column("id", sa.Integer(), primary_key=True, autoincrement=True),
        sa.Column("code", sa.String(length=20), nullable=False, unique=True),
        sa.Column("capacity_id", sa.Integer(), sa.ForeignKey("keg_capacity.id"), nullable=False),
        sa.Column("state_id", sa.Integer(), sa.ForeignKey("keg_state.id"), nullable=False),
        sa.Column("location_id", sa.Integer(), sa.ForeignKey("keg_location.id"), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.TIMESTAMP(), nullable=False),
        sa.Column("updated_at", sa.TIMESTAMP(), nullable=True),
    )

    op.create_table(
        "keg_fill",
        sa.Column("id", sa.BigInteger(), primary_key=True, autoincrement=True),
        sa.Column("keg_id", sa.Integer(), sa.ForeignKey("keg.id"), nullable=False),
        sa.Column("lot_id", sa.BigInteger(), sa.ForeignKey("inventory_lot.id"), nullable=False),
        sa.Column("production_order_id", sa.BigInteger(), sa.ForeignKey("production_order.id"), nullable=False),
        sa.Column("transfer_date", sa.Date(), nullable=False),
        sa.Column("emptied_at", sa.TIMESTAMP(), nullable=True),
        sa.Column("created_at", sa.TIMESTAMP(), nullable=False),
    )
    op.create_index("ix_keg_fill_keg_id", "keg_fill", ["keg_id"])
    op.create_index("ix_keg_fill_lot_id", "keg_fill", ["lot_id"])
    # At most one open fill per keg: a keg holds one lot at a time.
    op.create_index(
        "uq_keg_fill_open_keg", "keg_fill", ["keg_id"], unique=True,
        postgresql_where=sa.text("emptied_at IS NULL"),
    )


def downgrade() -> None:
    op.drop_index("uq_keg_fill_open_keg", table_name="keg_fill")
    op.drop_index("ix_keg_fill_lot_id", table_name="keg_fill")
    op.drop_index("ix_keg_fill_keg_id", table_name="keg_fill")
    op.drop_table("keg_fill")
    op.drop_table("keg")
    op.drop_column("keg_state", "is_fillable")
