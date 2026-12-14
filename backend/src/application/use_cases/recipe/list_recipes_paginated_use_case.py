from src.domain.repositories.recipe_repository import IRecipeRepository
from src.shared.pagination import Page, PaginationParams


class ListRecipesPaginatedUseCase:
    def __init__(self, recipe_repository: IRecipeRepository) -> None:
        self._recipe_repository = recipe_repository

    async def execute(
        self,
        params: PaginationParams,
        *,
        q: str | None = None,
        status: str = "active",
    ) -> Page[dict]:
        rows, total = await self._recipe_repository.list_paginated(
            offset=params.offset,
            limit=params.limit,
            q=q,
            status=status,
        )
        return Page(items=rows, total_items=total, params=params)
