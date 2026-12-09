from src.application.dtos.recipe.recipe_responses_dtos import (
    RecipeBeerOptionResponse,
    RecipeFormOptionsResponse,
    RecipeUomOptionResponse,
)
from src.domain.repositories.recipe_repository import IRecipeRepository


class ListRecipeFormOptionsUseCase:
    def __init__(self, recipe_repository: IRecipeRepository) -> None:
        self._recipe_repository = recipe_repository

    async def execute(self) -> RecipeFormOptionsResponse:
        beer_rows = await self._recipe_repository.list_beer_options()
        uom_rows = await self._recipe_repository.list_volume_uom_options()
        return RecipeFormOptionsResponse(
            beers=[RecipeBeerOptionResponse(id=beer_id, name=name) for beer_id, name in beer_rows],
            volume_uoms=[
                RecipeUomOptionResponse(id=uom_id, name=name, symbol=symbol)
                for uom_id, name, symbol in uom_rows
            ],
        )
