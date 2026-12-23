"""add_cancellation_reason_to_supply_entry_order

Revision ID: e3c8a1f6d054
Revises: b5d9e3f7a2c4
Create Date: 2026-12-23 16:59:15.000000

"""
from typing import Sequence, Union

from alembic import op


# revision identifiers, used by Alembic.
revision: str = 'e3c8a1f6d054'
down_revision: Union[str, Sequence[str], None] = 'b5d9e3f7a2c4'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # Some databases already have this column, created by hand.
    op.execute("ALTER TABLE supply_entry_order ADD COLUMN IF NOT EXISTS cancellation_reason TEXT")


def downgrade() -> None:
    """Downgrade schema."""
    # The column is kept: it may predate this migration and hold data.
    pass
