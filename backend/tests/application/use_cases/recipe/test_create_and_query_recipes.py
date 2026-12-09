from datetime import datetime
from decimal import Decimal

import pytest

from src.application.dtos.recipe.recipe_commands_dtos import (
    CreateRecipeCommand,
    CreateRecipeIngredientData,
    CreateRecipeMeasurementData,
)
from src.application.use_cases.recipe.create_recipe_use_case import CreateRecipeUseCase
from src.application.use_cases.recipe.get_recipe_by_id_use_case import GetRecipeByIdUseCase
from src.application.use_cases.recipe.list_recipe_versions_use_case import (
    ListRecipeVersionsUseCase,
)
from src.application.use_cases.recipe.recipe_response_mapper import RecipeResponseMapper
from src.domain.exceptions.recipe_exceptions import (
    BeerNotFoundException,
    RecipeNotFoundException,
    RecipeUomMismatchException,
)

from fakes import (
    FakeBeerRepository,
    FakeItemRepository,
    FakeRecipeRepository,
    FakeUomRepository,
)


def make_command(**overrides):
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
            )
        ],
        "measurements": [
            CreateRecipeMeasurementData(name="ABV", value=Decimal("5.2"), unit="%")
        ],
    }
    data.update(overrides)
    return CreateRecipeCommand(**data)


def make_create_use_case(repository=None):
    repository = repository or FakeRecipeRepository()
    items = FakeItemRepository()
    uoms = FakeUomRepository()
    use_case = CreateRecipeUseCase(
        recipe_repository=repository,
        beer_repository=FakeBeerRepository(),
        item_repository=items,
        uom_repository=uoms,
    )
    return use_case, repository


@pytest.mark.asyncio
async def test_create_recipe_persists_complete_first_version():
    use_case, repository = make_create_use_case()

    result = await use_case.execute(make_command())

    assert result.id == 1
    assert result.version == 1
    assert result.beer_name == "IPA"
    assert result.reference_quantity == Decimal("100")
    assert result.expected_quantity == Decimal("90")
    assert result.volume_uom_symbol == "L"
    assert result.ingredients[0].ingredient_item_name == "Malt"
    assert result.ingredients[0].uom_symbol == "kg"
    assert result.measurements[0].name == "ABV"
    assert repository.rows[0].is_active is True


@pytest.mark.asyncio
async def test_create_for_same_beer_closes_previous_and_persists_new_snapshot():
    use_case, repository = make_create_use_case()
    first = await use_case.execute(make_command())

    second = await use_case.execute(
        make_command(
            expected_quantity=Decimal("95"),
            ingredients=[
                CreateRecipeIngredientData(
                    ingredient_item_id=30,
                    quantity=Decimal("0.8"),
                    uom_id=3,
                )
            ],
        )
    )

    assert first.version == 1
    assert second.version == 2
    assert repository.rows[0].is_active is False
    assert repository.rows[0].valid_to is not None
    assert repository.rows[0].ingredients[0].ingredient_item_id == 20
    assert repository.rows[1].ingredients[0].ingredient_item_id == 30
    assert repository.rows[1].is_active is True


@pytest.mark.asyncio
async def test_create_rejects_non_volume_recipe_uom_without_persisting():
    use_case, repository = make_create_use_case()

    with pytest.raises(RecipeUomMismatchException, match="VOLUME"):
        await use_case.execute(make_command(volume_uom_id=3))

    assert repository.rows == []


@pytest.mark.asyncio
async def test_create_rejects_unknown_beer_without_persisting():
    use_case, repository = make_create_use_case()

    with pytest.raises(BeerNotFoundException):
        await use_case.execute(make_command(beer_id=999))

    assert repository.rows == []


@pytest.mark.asyncio
async def test_list_versions_returns_complete_history_and_get_by_id_returns_snapshot():
    create, repository = make_create_use_case()
    first = await create.execute(make_command())
    second = await create.execute(make_command(expected_quantity=Decimal("95")))
    items = FakeItemRepository()
    uoms = FakeUomRepository()
    mapper = RecipeResponseMapper(items, uoms)

    versions = await ListRecipeVersionsUseCase(repository, mapper).execute(10)
    detail = await GetRecipeByIdUseCase(repository, mapper).execute(first.id)

    assert [recipe.version for recipe in versions] == [2, 1]
    assert detail.id == first.id
    assert detail.is_active is False
    assert detail.expected_quantity == Decimal("100") - Decimal("10")
    assert second.id != first.id


@pytest.mark.asyncio
async def test_get_by_id_returns_deactivated_recipe_for_read_only_detail():
    create, repository = make_create_use_case()
    recipe = await create.execute(make_command())
    stored = repository.rows[0]
    stored.is_active = False
    stored.deleted_at = datetime(2026, 1, 11)
    mapper = RecipeResponseMapper(FakeItemRepository(), FakeUomRepository())

    detail = await GetRecipeByIdUseCase(repository, mapper).execute(recipe.id)

    assert detail.id == recipe.id
    assert detail.is_active is False


@pytest.mark.asyncio
async def test_get_unknown_recipe_raises_not_found():
    use_case = GetRecipeByIdUseCase(
        FakeRecipeRepository(),
        RecipeResponseMapper(FakeItemRepository(), FakeUomRepository()),
    )

    with pytest.raises(RecipeNotFoundException):
        await use_case.execute(999)
