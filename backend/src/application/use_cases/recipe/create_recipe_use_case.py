from datetime import datetime, timezone

from src.application.dtos.recipe.recipe_commands_dtos import CreateRecipeCommand
from src.application.dtos.recipe.recipe_responses_dtos import RecipeResponse
from src.application.use_cases.recipe.recipe_response_mapper import RecipeResponseMapper
from src.domain.entities.recipe import Recipe, RecipeIngredient, RecipeMeasurement
from src.domain.exceptions.item_exceptions import ItemNotFoundException
from src.domain.exceptions.recipe_exceptions import (
    BeerNotFoundException,
    RecipeUomMismatchException,
    RecipeVersionNotActiveException,
)
from src.domain.repositories.beer_repository import IBeerRepository
from src.domain.repositories.item_repository import IItemRepostory
from src.domain.repositories.recipe_repository import IRecipeRepository
from src.domain.repositories.uom_repository import IUomRepository
from src.domain.value_objects.uom_type import UomType


class CreateRecipeUseCase:
    def __init__(
        self,
        recipe_repository: IRecipeRepository,
        beer_repository: IBeerRepository,
        item_repository: IItemRepostory,
        uom_repository: IUomRepository,
    ) -> None:
        self._recipe_repository = recipe_repository
        self._beer_repository = beer_repository
        self._item_repository = item_repository
        self._uom_repository = uom_repository
        self._response_mapper = RecipeResponseMapper(item_repository, uom_repository)

    async def execute(
        self,
        command: CreateRecipeCommand,
        *,
        expected_active_recipe_id: int | None = None,
    ) -> RecipeResponse:
        if not await self._beer_repository.exists(command.beer_id):
            raise BeerNotFoundException(command.beer_id)

        await self._validate_uoms(command)
        now = datetime.now(timezone.utc).replace(tzinfo=None)

        active = await self._recipe_repository.get_active_by_beer_id(
            command.beer_id, for_update=True
        )
        if (
            expected_active_recipe_id is not None
            and (active is None or active.id != expected_active_recipe_id)
        ):
            raise RecipeVersionNotActiveException(expected_active_recipe_id)

        latest = active or await self._recipe_repository.get_latest_by_beer_id(
            command.beer_id, for_update=True
        )
        if active is not None:
            active.close(now)
            await self._recipe_repository.save(active)

        recipe = Recipe(
            beer_id=command.beer_id,
            version=latest.version + 1 if latest else 1,
            reference_quantity=command.reference_quantity,
            expected_quantity=command.expected_quantity,
            volume_uom_id=command.volume_uom_id,
            valid_from=now,
            created_at=now,
            ingredients=[
                RecipeIngredient(
                    ingredient_item_id=line.ingredient_item_id,
                    quantity=line.quantity,
                    uom_id=line.uom_id,
                    created_at=now,
                )
                for line in command.ingredients
            ],
            measurements=[
                RecipeMeasurement(
                    name=measurement.name,
                    value=measurement.value,
                    unit=measurement.unit,
                )
                for measurement in command.measurements
            ],
        )
        await self._recipe_repository.add(recipe)
        return await self._response_mapper.map(recipe)

    async def _validate_uoms(self, command: CreateRecipeCommand) -> None:
        volume_uom = await self._uom_repository.get_by_id(command.volume_uom_id)
        if volume_uom is None:
            raise ValueError(f"UOM {command.volume_uom_id} not found")
        if volume_uom.uom_type != UomType.VOLUME:
            raise RecipeUomMismatchException("Recipe volume UOM must be of type VOLUME")

        for line in command.ingredients:
            item = await self._item_repository.get_by_id(line.ingredient_item_id)
            if item is None:
                raise ItemNotFoundException(line.ingredient_item_id)
            ingredient_uom = await self._uom_repository.get_by_id(line.uom_id)
            base_uom = await self._uom_repository.get_by_id(item.base_uom_id)
            if ingredient_uom is None or base_uom is None:
                raise ValueError(f"UOM for ingredient {line.ingredient_item_id} not found")
            if ingredient_uom.uom_type != base_uom.uom_type:
                raise RecipeUomMismatchException(
                    f"UOM {ingredient_uom.symbol} is not coherent with ingredient "
                    f"{line.ingredient_item_id} base UOM {base_uom.symbol}"
                )
