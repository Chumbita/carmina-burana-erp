from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession

from src.application.use_cases.recipe.create_recipe_use_case import CreateRecipeUseCase
from src.application.use_cases.recipe.delete_recipe_use_case import DeleteRecipeUseCase
from src.application.use_cases.recipe.edit_recipe_use_case import EditRecipeUseCase
from src.application.use_cases.recipe.scale_recipe_use_case import ScaleRecipeUseCase
from src.application.use_cases.recipe.get_recipe_by_id_use_case import GetRecipeByIdUseCase
from src.application.use_cases.recipe.list_active_recipes_use_case import ListActiveRecipesUseCase
from src.application.use_cases.recipe.list_recipe_versions_use_case import ListRecipeVersionsUseCase
from src.application.use_cases.recipe.list_recipes_paginated_use_case import (
    ListRecipesPaginatedUseCase,
)
from src.application.use_cases.recipe.list_recipe_form_options_use_case import (
    ListRecipeFormOptionsUseCase,
)
from src.application.use_cases.recipe.recipe_response_mapper import RecipeResponseMapper
from src.infrastructure.database.deps import get_db
from src.infrastructure.database.repositories.beer_repository import BeerRepository
from src.infrastructure.database.repositories.item_repository import ItemRepository
from src.infrastructure.database.repositories.recipe_repository import RecipeRepository
from src.infrastructure.database.repositories.uom_repository import UomRepository


def _response_mapper(session: AsyncSession) -> RecipeResponseMapper:
    return RecipeResponseMapper(ItemRepository(session), UomRepository(session))


def get_create_recipe_use_case(
    session: AsyncSession = Depends(get_db),
) -> CreateRecipeUseCase:
    return CreateRecipeUseCase(
        RecipeRepository(session),
        BeerRepository(session),
        ItemRepository(session),
        UomRepository(session),
    )


def get_delete_recipe_use_case(
    session: AsyncSession = Depends(get_db),
) -> DeleteRecipeUseCase:
    return DeleteRecipeUseCase(RecipeRepository(session))


def get_edit_recipe_use_case(
    session: AsyncSession = Depends(get_db),
) -> EditRecipeUseCase:
    recipe_repository = RecipeRepository(session)
    create_use_case = CreateRecipeUseCase(
        recipe_repository,
        BeerRepository(session),
        ItemRepository(session),
        UomRepository(session),
    )
    return EditRecipeUseCase(recipe_repository, create_use_case)


def get_scale_recipe_use_case(
    session: AsyncSession = Depends(get_db),
) -> ScaleRecipeUseCase:
    return ScaleRecipeUseCase(
        RecipeRepository(session),
        ItemRepository(session),
        UomRepository(session),
    )


def get_list_active_recipes_use_case(
    session: AsyncSession = Depends(get_db),
) -> ListActiveRecipesUseCase:
    return ListActiveRecipesUseCase(RecipeRepository(session), _response_mapper(session))


def get_list_recipe_form_options_use_case(
    session: AsyncSession = Depends(get_db),
) -> ListRecipeFormOptionsUseCase:
    return ListRecipeFormOptionsUseCase(RecipeRepository(session))


def get_list_recipes_paginated_use_case(
    session: AsyncSession = Depends(get_db),
) -> ListRecipesPaginatedUseCase:
    return ListRecipesPaginatedUseCase(RecipeRepository(session))


def get_list_recipe_versions_use_case(
    session: AsyncSession = Depends(get_db),
) -> ListRecipeVersionsUseCase:
    return ListRecipeVersionsUseCase(RecipeRepository(session), _response_mapper(session))


def get_recipe_by_id_use_case(
    session: AsyncSession = Depends(get_db),
) -> GetRecipeByIdUseCase:
    return GetRecipeByIdUseCase(RecipeRepository(session), _response_mapper(session))
