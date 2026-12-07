from datetime import datetime, timezone

from src.domain.exceptions.recipe_exceptions import (
    RecipeNotFoundException,
    RecipeVersionReferencedException,
)
from src.domain.repositories.recipe_repository import IRecipeRepository


class DeleteRecipeUseCase:
    """Soft-deletes only unreferenced recipe versions; never physically deletes."""

    def __init__(self, recipe_repository: IRecipeRepository) -> None:
        self._recipe_repository = recipe_repository

    async def execute(self, recipe_id: int) -> None:
        recipe = await self._recipe_repository.get_by_id(recipe_id, for_update=True)
        if recipe is None:
            raise RecipeNotFoundException(recipe_id)
        if await self._recipe_repository.has_production_references(recipe_id):
            raise RecipeVersionReferencedException(recipe_id)

        now = datetime.now(timezone.utc).replace(tzinfo=None)
        if recipe.is_active:
            recipe.close(now)
        recipe.deleted_at = now
        await self._recipe_repository.save(recipe)
