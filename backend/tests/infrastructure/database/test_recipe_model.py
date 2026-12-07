from datetime import datetime
from decimal import Decimal

from sqlalchemy import UniqueConstraint

from src.domain.entities.recipe import Recipe, RecipeIngredient, RecipeMeasurement
from src.infrastructure.database.models.recipe_model import RecipeModel
from src.infrastructure.database.repositories.recipe_repository import RecipeRepository


NOW = datetime(2026, 1, 10, 12, 0, 0)


def test_recipe_model_enforces_unique_beer_version_and_single_active_version():
    constraints = [
        constraint
        for constraint in RecipeModel.__table__.constraints
        if isinstance(constraint, UniqueConstraint)
    ]

    assert any(
        [column.name for column in constraint.columns] == ["beer_id", "version"]
        for constraint in constraints
    )
    active_index = RecipeModel.__table__.indexes
    assert any(
        index.unique
        and [column.name for column in index.columns] == ["beer_id"]
        and index.dialect_options["postgresql"]["where"] is not None
        for index in active_index
    )


def test_recipe_repository_maps_complete_snapshot_without_bom_entities():
    recipe = Recipe(
        id=7,
        beer_id=10,
        version=3,
        reference_quantity=Decimal("100"),
        expected_quantity=Decimal("90"),
        volume_uom_id=2,
        valid_from=NOW,
        created_at=NOW,
        ingredients=[
            RecipeIngredient(
                id=8,
                recipe_id=7,
                ingredient_item_id=20,
                quantity=Decimal("25.5"),
                uom_id=3,
                created_at=NOW,
            )
        ],
        measurements=[
            RecipeMeasurement(
                id=9,
                recipe_id=7,
                name="ABV",
                value=Decimal("5.2"),
                unit="%",
            )
        ],
    )

    model = RecipeRepository._to_model(recipe)
    restored = RecipeRepository._to_entity(model)

    assert restored.id == 7
    assert restored.beer_id == 10
    assert restored.version == 3
    assert restored.expected_quantity == Decimal("90")
    assert restored.ingredients[0].ingredient_item_id == 20
    assert restored.ingredients[0].quantity == Decimal("25.5")
    assert restored.measurements[0].name == "ABV"
    assert restored.measurements[0].value == Decimal("5.2")
