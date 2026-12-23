"""merge_kegs_and_recipes

Revision ID: b5d9e3f7a2c4
Revises: d8b3f6a1c5e2, e82a6c4d9b13
Create Date: 2026-12-23 16:51:07.000000

"""
from typing import Sequence, Union


# revision identifiers, used by Alembic.
revision: str = 'b5d9e3f7a2c4'
down_revision: Union[str, Sequence[str], None] = ('d8b3f6a1c5e2', 'e82a6c4d9b13')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
