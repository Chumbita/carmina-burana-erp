import pytest

from src.presentation.schemas.supply_schemas import CreateSupplyRequestSchema


@pytest.mark.parametrize("category", ["Conservantes", "Sabores"])
def test_create_supply_request_accepts_new_supply_categories(category: str) -> None:
    request = CreateSupplyRequestSchema(
        name="Insumo de prueba",
        brand_id=1,
        base_uom_id=1,
        min_stock_level=0,
        supply_category=category,
    )

    assert request.supply_category.value == category


def test_create_supply_request_keeps_existing_category_value() -> None:
    request = CreateSupplyRequestSchema(
        name="Malta Pilsen",
        brand_id=1,
        base_uom_id=1,
        min_stock_level=0,
        supply_category="Malta",
    )

    assert request.supply_category.value == "Malta"
