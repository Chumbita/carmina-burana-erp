from datetime import datetime
from decimal import Decimal

import pytest

from src.application.use_cases.recipe.delete_recipe_use_case import DeleteRecipeUseCase
from src.domain.entities.recipe import Recipe, RecipeIngredient
from src.domain.exceptions.recipe_exceptions import RecipeNotFoundException, RecipeVersionReferencedException


NOW = datetime(2026, 12, 1)


class FakeRecipeRepository:
    def __init__(self, *, referenced=False):
        self.referenced = referenced
        self.recipe = Recipe(
            id=5,
            beer_id=10,
            version=2,
            reference_quantity=Decimal("100"),
            expected_quantity=Decimal("90"),
            volume_uom_id=2,
            valid_from=NOW,
            created_at=NOW,
            ingredients=[
                RecipeIngredient(
                    ingredient_item_id=20,
                    quantity=Decimal("2"),
                    uom_id=3,
                    created_at=NOW,
                )
            ],
        )
        self.saved = []
        self.last_recipe_read_for_update = False

    async def get_by_id(self, recipe_id, *, for_update=False):
        self.last_recipe_read_for_update = for_update
        return self.recipe if self.recipe and recipe_id == self.recipe.id else None

    async def has_production_references(self, recipe_id):
        return self.referenced

    async def save(self, recipe):
        self.saved.append(recipe)


@pytest.mark.asyncio
async def test_delete_referenced_recipe_version_is_rejected_without_mutation():
    repository = FakeRecipeRepository(referenced=True)

    with pytest.raises(RecipeVersionReferencedException):
        await DeleteRecipeUseCase(repository).execute(5)

    assert repository.last_recipe_read_for_update is True
    assert repository.recipe.deleted_at is None
    assert repository.recipe.is_active is True
    assert repository.saved == []


@pytest.mark.asyncio
async def test_delete_unreferenced_recipe_version_is_soft_delete_only():
    repository = FakeRecipeRepository()

    await DeleteRecipeUseCase(repository).execute(5)

    assert repository.last_recipe_read_for_update is True
    assert repository.recipe.deleted_at is not None
    assert repository.recipe.is_active is False
    assert repository.saved == [repository.recipe]


@pytest.mark.asyncio
async def test_delete_unknown_recipe_version_is_not_found():
    repository = FakeRecipeRepository()
    repository.recipe = None

    with pytest.raises(RecipeNotFoundException):
        await DeleteRecipeUseCase(repository).execute(999)
