from src.application.dtos.recipe.recipe_responses_dtos import (
    RecipeBeerOptionResponse,
    RecipeFormOptionsResponse,
    RecipeIngredientOptionResponse,
    RecipeUomOptionResponse,
)
from src.domain.repositories.recipe_repository import IRecipeRepository


class ListRecipeFormOptionsUseCase:
    def __init__(self, recipe_repository: IRecipeRepository) -> None:
        self._recipe_repository = recipe_repository

    async def execute(
        self,
        *,
        available_for_new_recipe: bool = False,
        include_inactive_ingredients: bool = False,
    ) -> RecipeFormOptionsResponse:
        beer_rows = await self._recipe_repository.list_beer_options(
            available_for_new_recipe=available_for_new_recipe
        )
        uom_rows = await self._recipe_repository.list_volume_uom_options()
        ingredient_rows = await self._recipe_repository.list_ingredient_options(
            include_inactive=include_inactive_ingredients
        )
        return RecipeFormOptionsResponse(
            beers=[RecipeBeerOptionResponse(id=beer_id, name=name) for beer_id, name in beer_rows],
            volume_uoms=[
                RecipeUomOptionResponse(id=uom_id, name=name, symbol=symbol)
                for uom_id, name, symbol in uom_rows
            ],
            ingredients=[
                RecipeIngredientOptionResponse(
                    item_id=item_id,
                    name=name,
                    category=category,
                    uom_id=uom_id,
                    uom_symbol=uom_symbol,
                )
                for item_id, name, category, uom_id, uom_symbol in ingredient_rows
            ],
        )
