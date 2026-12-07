from src.application.dtos.recipe.recipe_responses_dtos import RecipeResponse
from src.application.use_cases.recipe.recipe_response_mapper import RecipeResponseMapper
from src.domain.repositories.recipe_repository import IRecipeRepository


class ListActiveRecipesUseCase:
    def __init__(
        self,
        recipe_repository: IRecipeRepository,
        response_mapper: RecipeResponseMapper,
    ) -> None:
        self._recipe_repository = recipe_repository
        self._response_mapper = response_mapper

    async def execute(self) -> list[RecipeResponse]:
        recipes = await self._recipe_repository.list_active()
        return [await self._response_mapper.map(recipe) for recipe in recipes]
