from datetime import datetime
from decimal import Decimal

import pytest

from src.domain.entities.production_order import ProductionOrder


def test_recipe_backed_order_requires_exactly_one_pinned_recipe_or_bom():
    order = ProductionOrder(
        item_id=10,
        bom_id=None,
        recipe_version_id=41,
        planned_quantity=Decimal("120"),
        created_at=datetime(2026, 12, 1),
    )

    assert order.bom_id is None
    assert order.recipe_version_id == 41

    with pytest.raises(ValueError, match="Exactly one"):
        ProductionOrder(
            item_id=10,
            bom_id=None,
            recipe_version_id=None,
            planned_quantity=Decimal("120"),
            created_at=datetime(2026, 12, 1),
        )

    with pytest.raises(ValueError, match="Exactly one"):
        ProductionOrder(
            item_id=10,
            bom_id=7,
            recipe_version_id=41,
            planned_quantity=Decimal("120"),
            created_at=datetime(2026, 12, 1),
        )


def test_bom_backed_order_remains_supported():
    order = ProductionOrder(
        item_id=10,
        bom_id=7,
        recipe_version_id=None,
        planned_quantity=Decimal("120"),
        created_at=datetime(2026, 12, 1),
    )

    assert order.bom_id == 7
    assert order.recipe_version_id is None
