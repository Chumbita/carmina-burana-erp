from decimal import Decimal

import pytest

from src.application.dtos.recipe.recipe_commands_dtos import (
    CreateRecipeCommand,
    CreateRecipeIngredientData,
    CreateRecipeMeasurementData,
)
from src.application.use_cases.recipe.create_recipe_use_case import CreateRecipeUseCase
from src.application.use_cases.recipe.edit_recipe_use_case import EditRecipeUseCase
from src.application.use_cases.recipe.scale_recipe_use_case import ScaleRecipeUseCase
from src.domain.exceptions.recipe_exceptions import (
    RecipeUomMismatchException,
    RecipeVersionNotActiveException,
)

from fakes import (
    FakeBeerRepository,
    FakeItemRepository,
    FakeRecipeRepository,
    FakeUomRepository,
)


def command(**overrides):
    data = {
        "beer_id": 10,
        "reference_quantity": Decimal("100"),
        "expected_quantity": Decimal("90"),
        "volume_uom_id": 2,
        "ingredients": [
            CreateRecipeIngredientData(
                ingredient_item_id=20,
                quantity=Decimal("25.5"),
                uom_id=3,
            ),
            CreateRecipeIngredientData(
                ingredient_item_id=30,
                quantity=Decimal("0.8"),
                uom_id=3,
            ),
        ],
        "measurements": [
            CreateRecipeMeasurementData(name="ABV", value=Decimal("5.2"), unit="%")
        ],
    }
    data.update(overrides)
    return CreateRecipeCommand(**data)


def make_use_cases():
    repository = FakeRecipeRepository()
    items = FakeItemRepository()
    uoms = FakeUomRepository()
    create = CreateRecipeUseCase(
        repository,
        FakeBeerRepository(),
        items,
        uoms,
    )
    return repository, items, uoms, create


@pytest.mark.asyncio
async def test_edit_active_recipe_creates_successor_and_preserves_original_snapshot():
    repository, items, uoms, create = make_use_cases()
    first = await create.execute(command())
    edit = EditRecipeUseCase(repository, create)

    second = await edit.execute(first.id, command(expected_quantity=Decimal("95")))

    assert second.id != first.id
    assert second.version == first.version + 1
    assert second.is_active is True
    original = await repository.get_by_id(first.id)
    assert original.is_active is False
    assert original.ingredients[0].quantity == Decimal("25.5")
    assert original.expected_quantity == Decimal("90")
    assert repository.rows[1].expected_quantity == Decimal("95")


@pytest.mark.asyncio
async def test_edit_historical_recipe_is_rejected_without_new_version():
    repository, _, _, create = make_use_cases()
    first = await create.execute(command())
    await create.execute(command(expected_quantity=Decimal("92")))

    with pytest.raises(RecipeVersionNotActiveException):
        await EditRecipeUseCase(repository, create).execute(first.id, command())

    assert len(repository.rows) == 2


@pytest.mark.asyncio
async def test_scale_converts_target_volume_uom_and_returns_ingredient_units_unchanged():
    repository, items, uoms, create = make_use_cases()
    recipe = await create.execute(command())
    use_case = ScaleRecipeUseCase(repository, items, uoms)

    result = await use_case.execute(recipe.id, Decimal("200000"), 4)

    assert result.target_quantity == Decimal("200000")
    assert result.target_uom_symbol == "ml"
    assert result.expected_output_quantity == Decimal("180000")
    assert result.ingredients[0].quantity == Decimal("51.0")
    assert result.ingredients[0].uom_symbol == "kg"
    assert result.ingredients[1].quantity == Decimal("1.6")
    assert result.ingredients[1].uom_symbol == "kg"


@pytest.mark.asyncio
async def test_scale_rejects_mass_uom_and_unknown_recipe():
    repository, items, uoms, create = make_use_cases()
    recipe = await create.execute(command())
    use_case = ScaleRecipeUseCase(repository, items, uoms)

    with pytest.raises(RecipeUomMismatchException):
        await use_case.execute(recipe.id, Decimal("200"), 3)
    with pytest.raises(ValueError, match="not found"):
        await use_case.execute(999, Decimal("200"), 2)
