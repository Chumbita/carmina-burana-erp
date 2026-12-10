from src.application.dtos.recipe.recipe_commands_dtos import CreateRecipeCommand
from src.application.dtos.recipe.recipe_responses_dtos import RecipeResponse
from src.application.use_cases.recipe.create_recipe_use_case import CreateRecipeUseCase
from src.domain.exceptions.recipe_exceptions import (
    RecipeNotFoundException,
    RecipeVersionNotActiveException,
)
from src.domain.repositories.recipe_repository import IRecipeRepository


class EditRecipeUseCase:
    """Creates a successor snapshot instead of mutating an existing recipe."""

    def __init__(
        self,
        recipe_repository: IRecipeRepository,
        create_recipe_use_case: CreateRecipeUseCase,
    ) -> None:
        self._recipe_repository = recipe_repository
        self._create_recipe_use_case = create_recipe_use_case

    async def execute(
        self, recipe_id: int, command: CreateRecipeCommand
    ) -> RecipeResponse:
        current = await self._recipe_repository.get_by_id(recipe_id)
        if current is None:
            raise RecipeNotFoundException(recipe_id)
        if not current.is_active:
            raise RecipeVersionNotActiveException(recipe_id)
        if current.beer_id != command.beer_id:
            raise ValueError("beer_id cannot change when editing a recipe")

        return await self._create_recipe_use_case.execute(
            command,
            expected_active_recipe_id=recipe_id,
        )
