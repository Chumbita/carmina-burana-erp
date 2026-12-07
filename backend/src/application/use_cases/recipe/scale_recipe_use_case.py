from decimal import Decimal

from src.application.dtos.recipe.recipe_responses_dtos import (
    ScaledRecipeIngredientResponse,
    ScaledRecipeResponse,
)
from src.domain.exceptions.recipe_exceptions import RecipeUomMismatchException
from src.domain.repositories.item_repository import IItemRepostory
from src.domain.repositories.recipe_repository import IRecipeRepository
from src.domain.repositories.uom_repository import IUomRepository
from src.domain.value_objects.uom_type import UomType


class ScaleRecipeUseCase:
    def __init__(
        self,
        recipe_repository: IRecipeRepository,
        item_repository: IItemRepostory,
        uom_repository: IUomRepository,
    ) -> None:
        self._recipe_repository = recipe_repository
        self._item_repository = item_repository
        self._uom_repository = uom_repository

    async def execute(
        self,
        recipe_id: int,
        target_quantity: Decimal,
        target_uom_id: int,
    ) -> ScaledRecipeResponse:
        if target_quantity is None or not target_quantity.is_finite() or target_quantity <= 0:
            raise ValueError("target_quantity must be greater than zero")

        recipe = await self._recipe_repository.get_by_id(recipe_id)
        if recipe is None:
            raise ValueError(f"Recipe {recipe_id} not found")

        source_uom = await self._uom_repository.get_by_id(recipe.volume_uom_id)
        target_uom = await self._uom_repository.get_by_id(target_uom_id)
        if source_uom is None or target_uom is None:
            raise ValueError("Recipe volume UOM not found")
        if source_uom.uom_type != UomType.VOLUME or target_uom.uom_type != UomType.VOLUME:
            raise RecipeUomMismatchException("Scaling requires VOLUME units")
        if source_uom.factor_to_base is None or target_uom.factor_to_base is None:
            raise RecipeUomMismatchException("Volume UOM conversion factor is required")

        source_base_quantity = recipe.reference_quantity * Decimal(
            str(source_uom.factor_to_base)
        )
        target_base_quantity = target_quantity * Decimal(str(target_uom.factor_to_base))
        ratio = target_base_quantity / source_base_quantity
        expected_output_quantity = (
            recipe.expected_quantity
            * ratio
            * Decimal(str(source_uom.factor_to_base))
            / Decimal(str(target_uom.factor_to_base))
        )

        ingredients = []
        for line in recipe.ingredients:
            item = await self._item_repository.get_by_id(line.ingredient_item_id)
            uom = await self._uom_repository.get_by_id(line.uom_id)
            ingredients.append(
                ScaledRecipeIngredientResponse(
                    ingredient_item_id=line.ingredient_item_id,
                    ingredient_item_name=item.name if item else "",
                    quantity=line.quantity * ratio,
                    uom_id=line.uom_id,
                    uom_symbol=uom.symbol if uom else "",
                )
            )

        return ScaledRecipeResponse(
            recipe_id=recipe.id,
            version=recipe.version,
            target_quantity=target_quantity,
            target_uom_id=target_uom.id,
            target_uom_symbol=target_uom.symbol,
            expected_output_quantity=expected_output_quantity,
            ingredients=ingredients,
        )
