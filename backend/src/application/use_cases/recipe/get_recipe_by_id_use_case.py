from src.application.dtos.recipe.recipe_responses_dtos import RecipeResponse
from src.application.use_cases.recipe.recipe_response_mapper import RecipeResponseMapper
from src.domain.exceptions.recipe_exceptions import RecipeNotFoundException
from src.domain.repositories.recipe_repository import IRecipeRepository


class GetRecipeByIdUseCase:
    def __init__(
        self,
        recipe_repository: IRecipeRepository,
        response_mapper: RecipeResponseMapper,
    ) -> None:
        self._recipe_repository = recipe_repository
        self._response_mapper = response_mapper

    async def execute(self, recipe_id: int) -> RecipeResponse:
        recipe = await self._recipe_repository.get_detail_by_id(recipe_id)
        if recipe is None:
            raise RecipeNotFoundException(recipe_id)
        return await self._response_mapper.map(recipe)
