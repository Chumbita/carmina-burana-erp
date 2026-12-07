from datetime import datetime
from decimal import Decimal

import pytest

from src.domain.entities.recipe import Recipe, RecipeIngredient, RecipeMeasurement


NOW = datetime(2026, 1, 10, 12, 0, 0)


def make_recipe(**overrides) -> Recipe:
    data = {
        "beer_id": 10,
        "version": 1,
        "reference_quantity": Decimal("100"),
        "expected_quantity": Decimal("90"),
        "volume_uom_id": 2,
        "valid_from": NOW,
        "created_at": NOW,
        "ingredients": [
            RecipeIngredient(
                ingredient_item_id=20,
                quantity=Decimal("25.5"),
                uom_id=3,
                created_at=NOW,
            )
        ],
        "measurements": [
            RecipeMeasurement(name="ABV", value=Decimal("5.2"), unit="%")
        ],
    }
    data.update(overrides)
    return Recipe(**data)


def test_recipe_contains_reference_yield_expected_yield_and_measurements():
    recipe = make_recipe()

    assert recipe.beer_id == 10
    assert recipe.reference_quantity == Decimal("100")
    assert recipe.expected_quantity == Decimal("90")
    assert recipe.volume_uom_id == 2
    assert recipe.is_active is True
    assert recipe.ingredients[0].quantity == Decimal("25.5")
    assert recipe.measurements[0].name == "ABV"


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("reference_quantity", Decimal("0")),
        ("expected_quantity", Decimal("-1")),
        ("version", 0),
    ],
)
def test_recipe_rejects_invalid_quantities_and_version(field, value):
    with pytest.raises(ValueError, match=field):
        make_recipe(**{field: value})


def test_recipe_requires_at_least_one_ingredient():
    with pytest.raises(ValueError, match="at least one ingredient"):
        make_recipe(ingredients=[])


def test_ingredient_requires_positive_quantity():
    with pytest.raises(ValueError, match="quantity must be greater than zero"):
        RecipeIngredient(
            ingredient_item_id=20,
            quantity=Decimal("0"),
            uom_id=3,
            created_at=NOW,
        )


def test_recipe_rejects_duplicate_ingredients():
    ingredient = RecipeIngredient(
        ingredient_item_id=20,
        quantity=Decimal("10"),
        uom_id=3,
        created_at=NOW,
    )

    with pytest.raises(ValueError, match="Duplicate ingredient"):
        make_recipe(ingredients=[ingredient, ingredient])


def test_close_preserves_snapshot_and_sets_version_validity():
    recipe = make_recipe()
    original_quantity = recipe.ingredients[0].quantity
    closed_at = datetime(2026, 2, 1, 12, 0, 0)

    recipe.close(closed_at)

    assert recipe.is_active is False
    assert recipe.valid_to == closed_at
    assert recipe.ingredients[0].quantity == original_quantity


def test_close_rejects_date_before_version_start():
    with pytest.raises(ValueError, match="valid_to cannot be earlier"):
        make_recipe().close(datetime(2026, 1, 1, 12, 0, 0))
