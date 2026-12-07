"""add recipe version references to production orders

Revision ID: e82a6c4d9b13
Revises: c4a7d2e91f06
Create Date: 2026-12-20

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "e82a6c4d9b13"
down_revision: Union[str, Sequence[str], None] = "c4a7d2e91f06"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.alter_column("production_order", "bom_id", existing_type=sa.BigInteger(), nullable=True)
    op.add_column(
        "production_order",
        sa.Column("recipe_version_id", sa.BigInteger(), nullable=True),
    )
    op.create_foreign_key(
        "fk_production_order_recipe_version_id_recipe",
        "production_order",
        "recipe",
        ["recipe_version_id"],
        ["id"],
        ondelete="RESTRICT",
    )
    op.create_check_constraint(
        "ck_production_order_one_recipe_source",
        "production_order",
        "(bom_id IS NOT NULL AND recipe_version_id IS NULL) OR "
        "(bom_id IS NULL AND recipe_version_id IS NOT NULL)",
    )
    op.create_index(
        "ix_production_order_recipe_version_id",
        "production_order",
        ["recipe_version_id"],
    )


def downgrade() -> None:
    op.execute(
        "DO $$ BEGIN "
        "IF EXISTS (SELECT 1 FROM production_order WHERE recipe_version_id IS NOT NULL) THEN "
        "RAISE EXCEPTION 'Cannot downgrade: production orders reference recipe versions'; "
        "END IF; END $$;"
    )
    op.drop_index("ix_production_order_recipe_version_id", table_name="production_order")
    op.drop_constraint(
        "ck_production_order_one_recipe_source",
        "production_order",
        type_="check",
    )
    op.drop_constraint(
        "fk_production_order_recipe_version_id_recipe",
        "production_order",
        type_="foreignkey",
    )
    op.drop_column("production_order", "recipe_version_id")
    op.alter_column("production_order", "bom_id", existing_type=sa.BigInteger(), nullable=False)
