"""add versioned beer recipe tables

Revision ID: c4a7d2e91f06
Revises: 9f8e7d6c5b4a
Create Date: 2026-12-20

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "c4a7d2e91f06"
down_revision: Union[str, Sequence[str], None] = "9f8e7d6c5b4a"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "recipe",
        sa.Column("id", sa.BigInteger(), autoincrement=True, nullable=False),
        sa.Column("beer_id", sa.BigInteger(), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column("reference_quantity", sa.Numeric(14, 6), nullable=False),
        sa.Column("expected_quantity", sa.Numeric(14, 6), nullable=False),
        sa.Column("volume_uom_id", sa.Integer(), nullable=False),
        sa.Column("valid_from", sa.TIMESTAMP(), nullable=False),
        sa.Column("valid_to", sa.TIMESTAMP(), nullable=True),
        sa.Column("created_at", sa.TIMESTAMP(), nullable=False),
        sa.Column("deleted_at", sa.TIMESTAMP(), nullable=True),
        sa.CheckConstraint("expected_quantity > 0", name="ck_recipe_expected_positive"),
        sa.CheckConstraint("reference_quantity > 0", name="ck_recipe_reference_positive"),
        sa.CheckConstraint("version >= 1", name="ck_recipe_version_positive"),
        sa.ForeignKeyConstraint(["beer_id"], ["beer.item_id"]),
        sa.ForeignKeyConstraint(["volume_uom_id"], ["uom.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("beer_id", "version", name="uq_recipe_beer_version"),
    )
    op.create_index(
        "uq_recipe_active_beer",
        "recipe",
        ["beer_id"],
        unique=True,
        postgresql_where=sa.text("is_active = true AND deleted_at IS NULL"),
    )
    op.create_table(
        "recipe_ingredient",
        sa.Column("id", sa.BigInteger(), autoincrement=True, nullable=False),
        sa.Column("recipe_id", sa.BigInteger(), nullable=False),
        sa.Column("ingredient_item_id", sa.BigInteger(), nullable=False),
        sa.Column("quantity", sa.Numeric(18, 6), nullable=False),
        sa.Column("uom_id", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.TIMESTAMP(), nullable=False),
        sa.CheckConstraint("quantity > 0", name="ck_recipe_ingredient_quantity_positive"),
        sa.ForeignKeyConstraint(["ingredient_item_id"], ["item.id"]),
        sa.ForeignKeyConstraint(["recipe_id"], ["recipe.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["uom_id"], ["uom.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("recipe_id", "ingredient_item_id", name="uq_recipe_ingredient_item"),
    )
    op.create_table(
        "recipe_measurement",
        sa.Column("id", sa.BigInteger(), autoincrement=True, nullable=False),
        sa.Column("recipe_id", sa.BigInteger(), nullable=False),
        sa.Column("name", sa.String(length=80), nullable=False),
        sa.Column("value", sa.Numeric(18, 6), nullable=False),
        sa.Column("unit", sa.String(length=30), nullable=False),
        sa.ForeignKeyConstraint(["recipe_id"], ["recipe.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
    )


def downgrade() -> None:
    op.drop_table("recipe_measurement")
    op.drop_table("recipe_ingredient")
    op.drop_index("uq_recipe_active_beer", table_name="recipe")
    op.drop_table("recipe")
