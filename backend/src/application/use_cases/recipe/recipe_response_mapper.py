from src.application.dtos.recipe.recipe_responses_dtos import (
    RecipeIngredientResponse,
    RecipeMeasurementResponse,
    RecipeResponse,
)
from src.domain.entities.recipe import Recipe
from src.domain.repositories.item_repository import IItemRepostory
from src.domain.repositories.uom_repository import IUomRepository


class RecipeResponseMapper:
    def __init__(
        self,
        item_repository: IItemRepostory,
        uom_repository: IUomRepository,
    ) -> None:
        self._item_repository = item_repository
        self._uom_repository = uom_repository

    async def map(self, recipe: Recipe) -> RecipeResponse:
        beer = await self._item_repository.get_by_id(recipe.beer_id)
        volume_uom = await self._uom_repository.get_by_id(recipe.volume_uom_id)

        ingredients = []
        for line in recipe.ingredients:
            item = await self._item_repository.get_by_id(line.ingredient_item_id)
            uom = await self._uom_repository.get_by_id(line.uom_id)
            ingredients.append(
                RecipeIngredientResponse(
                    id=line.id,
                    ingredient_item_id=line.ingredient_item_id,
                    ingredient_item_name=item.name if item else "",
                    quantity=line.quantity,
                    uom_id=line.uom_id,
                    uom_symbol=uom.symbol if uom else "",
                )
            )

        return RecipeResponse(
            id=recipe.id,
            beer_id=recipe.beer_id,
            beer_name=beer.name if beer else "",
            version=recipe.version,
            is_active=recipe.is_active,
            reference_quantity=recipe.reference_quantity,
            expected_quantity=recipe.expected_quantity,
            volume_uom_id=recipe.volume_uom_id,
            volume_uom_symbol=volume_uom.symbol if volume_uom else "",
            valid_from=recipe.valid_from,
            valid_to=recipe.valid_to,
            created_at=recipe.created_at,
            ingredients=ingredients,
            measurements=[
                RecipeMeasurementResponse(
                    id=measurement.id,
                    name=measurement.name,
                    value=measurement.value,
                    unit=measurement.unit,
                )
                for measurement in recipe.measurements
            ],
        )
