from typing import Optional, Protocol, Sequence

from src.domain.entities.recipe import Recipe


class IRecipeRepository(Protocol):
    async def add(self, recipe: Recipe) -> None: ...

    async def save(self, recipe: Recipe) -> None: ...

    async def get_by_id(
        self, recipe_id: int, *, for_update: bool = False
    ) -> Optional[Recipe]: ...

    async def get_detail_by_id(self, recipe_id: int) -> Optional[Recipe]: ...

    async def get_active_by_beer_id(
        self, beer_id: int, *, for_update: bool = False
    ) -> Optional[Recipe]: ...

    async def get_latest_by_beer_id(
        self, beer_id: int, *, for_update: bool = False
    ) -> Optional[Recipe]: ...

    async def list_by_beer_id(self, beer_id: int) -> Sequence[Recipe]: ...

    async def list_beer_options(
        self, *, available_for_new_recipe: bool = False
    ) -> Sequence[tuple[int, str]]: ...

    async def list_volume_uom_options(self) -> Sequence[tuple[int, str, str]]: ...

    async def list_ingredient_options(
        self, *, include_inactive: bool = False
    ) -> Sequence[tuple[int, str, str, int, str]]: ...

    async def list_paginated(
        self,
        *,
        offset: int,
        limit: int,
        q: str | None,
        status: str,
    ) -> tuple[Sequence[dict], int]: ...

    async def has_production_references(self, recipe_id: int) -> bool: ...
