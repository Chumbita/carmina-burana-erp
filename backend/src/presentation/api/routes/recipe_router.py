from typing import Literal

from fastapi import APIRouter, Depends, Query, Response, status

from src.application.dtos.recipe.recipe_commands_dtos import (
    CreateRecipeCommand,
    CreateRecipeIngredientData,
    CreateRecipeMeasurementData,
)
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
from src.domain.entities.user import User
from src.presentation.dependencies.auth import get_current_user
from src.presentation.dependencies.use_cases.recipe import (
    get_create_recipe_use_case,
    get_delete_recipe_use_case,
    get_edit_recipe_use_case,
    get_list_active_recipes_use_case,
    get_list_recipe_versions_use_case,
    get_list_recipes_paginated_use_case,
    get_list_recipe_form_options_use_case,
    get_scale_recipe_use_case,
    get_recipe_by_id_use_case,
)
from src.presentation.schemas.recipe_schemas import (
    CreateRecipeRequestSchema,
    RecipeFormOptionsSchema,
    RecipePaginatedResponseSchema,
    RecipeResponseSchema,
    ScaleRecipeRequestSchema,
    ScaledRecipeResponseSchema,
)
from src.shared.pagination import parse_pagination


router = APIRouter(prefix="/recipes", tags=["Beer recipes"])


@router.get("", response_model=list[RecipeResponseSchema])
async def list_active_recipes(
    use_case: ListActiveRecipesUseCase = Depends(get_list_active_recipes_use_case),
):
    return await use_case.execute()


@router.get("/beers/{beer_id}/versions", response_model=list[RecipeResponseSchema])
async def list_recipe_versions(
    beer_id: int,
    use_case: ListRecipeVersionsUseCase = Depends(get_list_recipe_versions_use_case),
):
    return await use_case.execute(beer_id)


@router.get("/options", response_model=RecipeFormOptionsSchema)
async def list_recipe_form_options(
    use_case: ListRecipeFormOptionsUseCase = Depends(
        get_list_recipe_form_options_use_case
    ),
):
    return await use_case.execute()


@router.get("/paginated", response_model=RecipePaginatedResponseSchema)
async def list_recipes_paginated(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1),
    q: str | None = None,
    status_filter: Literal["active", "inactive", "all"] = Query(
        default="active", alias="status"
    ),
    use_case: ListRecipesPaginatedUseCase = Depends(
        get_list_recipes_paginated_use_case
    ),
):
    params = parse_pagination(page, page_size)
    search_term = q.strip() if q else None
    result = await use_case.execute(
        params,
        q=search_term or None,
        status=status_filter,
    )
    return RecipePaginatedResponseSchema(
        data=result.items,
        pagination={
            "page": result.params.page,
            "page_size": result.params.page_size,
            "total_items": result.total_items,
            "total_pages": result.total_pages,
        },
    )


@router.get("/{recipe_id}", response_model=RecipeResponseSchema)
async def get_recipe(
    recipe_id: int,
    use_case: GetRecipeByIdUseCase = Depends(get_recipe_by_id_use_case),
):
    return await use_case.execute(recipe_id)


@router.delete("/{recipe_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_recipe(
    recipe_id: int,
    use_case: DeleteRecipeUseCase = Depends(get_delete_recipe_use_case),
    _current_user: User = Depends(get_current_user),
):
    await use_case.execute(recipe_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.put("/{recipe_id}", response_model=RecipeResponseSchema)
async def edit_recipe(
    recipe_id: int,
    body: CreateRecipeRequestSchema,
    use_case: EditRecipeUseCase = Depends(get_edit_recipe_use_case),
    _current_user: User = Depends(get_current_user),
):
    command = CreateRecipeCommand(
        beer_id=body.beer_id,
        reference_quantity=body.reference_quantity,
        expected_quantity=body.expected_quantity,
        volume_uom_id=body.volume_uom_id,
        ingredients=[
            CreateRecipeIngredientData(
                ingredient_item_id=line.ingredient_item_id,
                quantity=line.quantity,
                uom_id=line.uom_id,
            )
            for line in body.ingredients
        ],
        measurements=[
            CreateRecipeMeasurementData(
                name=measurement.name,
                value=measurement.value,
                unit=measurement.unit,
            )
            for measurement in body.measurements
        ],
    )
    return await use_case.execute(recipe_id, command)


@router.post(
    "/{recipe_id}/scale",
    response_model=ScaledRecipeResponseSchema,
)
async def scale_recipe(
    recipe_id: int,
    body: ScaleRecipeRequestSchema,
    use_case: ScaleRecipeUseCase = Depends(get_scale_recipe_use_case),
):
    return await use_case.execute(recipe_id, body.target_quantity, body.target_uom_id)


@router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    response_model=RecipeResponseSchema,
)
async def create_recipe(
    body: CreateRecipeRequestSchema,
    use_case: CreateRecipeUseCase = Depends(get_create_recipe_use_case),
    _current_user: User = Depends(get_current_user),
):
    command = CreateRecipeCommand(
        beer_id=body.beer_id,
        reference_quantity=body.reference_quantity,
        expected_quantity=body.expected_quantity,
        volume_uom_id=body.volume_uom_id,
        ingredients=[
            CreateRecipeIngredientData(
                ingredient_item_id=line.ingredient_item_id,
                quantity=line.quantity,
                uom_id=line.uom_id,
            )
            for line in body.ingredients
        ],
        measurements=[
            CreateRecipeMeasurementData(
                name=measurement.name,
                value=measurement.value,
                unit=measurement.unit,
            )
            for measurement in body.measurements
        ],
    )
    return await use_case.execute(command)
