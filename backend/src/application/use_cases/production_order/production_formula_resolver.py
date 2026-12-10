from decimal import Decimal

from src.domain.exceptions.production_exceptions import BomNotFoundException
from src.domain.exceptions.recipe_exceptions import (
    BeerNotFoundException,
    RecipeNotFoundException,
    RecipeUomMismatchException,
    RecipeVersionNotActiveException,
)
from src.domain.repositories.item_repository import IItemRepostory
from src.domain.repositories.recipe_repository import IRecipeRepository
from src.domain.repositories.uom_repository import IUomRepository
from src.domain.repositories.bom_repository import IBomRepository
from src.domain.value_objects.uom_type import UomType


class ProductionFormulaResolver:
    """Resolves the immutable BOM or recipe snapshot used by an order."""

    def __init__(
        self,
        bom_repository: IBomRepository,
        recipe_repository: IRecipeRepository | None = None,
        item_repository: IItemRepostory | None = None,
        uom_repository: IUomRepository | None = None,
    ) -> None:
        self._bom_repository = bom_repository
        self._recipe_repository = recipe_repository
        self._item_repository = item_repository
        self._uom_repository = uom_repository

    async def resolve_for_planning(
        self,
        *,
        item_id: int,
        bom_id: int | None,
        recipe_version_id: int | None,
    ) -> dict:
        if (bom_id is None) == (recipe_version_id is None):
            raise ValueError("Exactly one of bom_id or recipe_version_id is required")
        if bom_id is not None:
            bom = await self._bom_repository.get_detailed_bom_by_id(bom_id)
            if bom is None:
                raise BomNotFoundException(bom_id)
            return bom

        recipe = await self._get_recipe(recipe_version_id, for_update=True)
        if not recipe.is_active:
            raise RecipeVersionNotActiveException(recipe_version_id)
        if recipe.beer_id != item_id:
            raise ValueError("item_id must match recipe beer_id")
        return await self._recipe_to_formula(recipe, item_id)

    async def resolve_for_order(self, order) -> dict:
        return await self.resolve_snapshot(
            item_id=order.item_id,
            bom_id=order.bom_id,
            recipe_version_id=order.recipe_version_id,
        )

    async def resolve_snapshot(
        self,
        *,
        item_id: int,
        bom_id: int | None,
        recipe_version_id: int | None,
    ) -> dict:
        if (bom_id is None) == (recipe_version_id is None):
            raise ValueError("Exactly one pinned BOM or recipe version is required")
        if recipe_version_id is None:
            bom = await self._bom_repository.get_detailed_bom_by_id(bom_id)
            if bom is None:
                raise BomNotFoundException(bom_id)
            return bom

        recipe = await self._get_recipe(recipe_version_id)
        if recipe.beer_id != item_id:
            raise ValueError("Order item does not match its pinned recipe beer")
        return await self._recipe_to_formula(recipe, item_id)

    async def _get_recipe(self, recipe_version_id: int, *, for_update: bool = False):
        if self._recipe_repository is None:
            raise ValueError("Recipe repository is not configured for production orders")
        recipe = await self._recipe_repository.get_by_id(
            recipe_version_id, for_update=for_update
        )
        if recipe is None:
            raise RecipeNotFoundException(recipe_version_id)
        return recipe

    async def _recipe_to_formula(self, recipe, item_id: int) -> dict:
        if self._item_repository is None or self._uom_repository is None:
            raise ValueError("Recipe UOM dependencies are not configured for production orders")

        beer = await self._item_repository.get_by_id(item_id)
        if beer is None:
            raise BeerNotFoundException(item_id)
        beer_uom = await self._uom_repository.get_by_id(beer.base_uom_id)
        recipe_uom = await self._uom_repository.get_by_id(recipe.volume_uom_id)
        if beer_uom is None or recipe_uom is None:
            raise RecipeUomMismatchException("Beer or recipe volume UOM was not found")
        if beer_uom.uom_type != UomType.VOLUME or recipe_uom.uom_type != UomType.VOLUME:
            raise RecipeUomMismatchException("Recipe production requires volume UOMs")
        if beer_uom.factor_to_base is None or recipe_uom.factor_to_base is None:
            raise RecipeUomMismatchException("Volume UOM conversion factors are required")

        beer_factor = Decimal(str(beer_uom.factor_to_base))
        recipe_factor = Decimal(str(recipe_uom.factor_to_base))
        reference_in_beer_uom = recipe.reference_quantity * recipe_factor / beer_factor
        formula_lines = []
        for line in recipe.ingredients:
            ingredient = await self._item_repository.get_by_id(line.ingredient_item_id)
            source_uom = await self._uom_repository.get_by_id(line.uom_id)
            base_uom = (
                await self._uom_repository.get_by_id(ingredient.base_uom_id)
                if ingredient is not None
                else None
            )
            if ingredient is None:
                raise ValueError(f"Recipe ingredient {line.ingredient_item_id} was not found")
            if source_uom is None or base_uom is None:
                raise RecipeUomMismatchException(
                    f"UOM for ingredient {line.ingredient_item_id} was not found"
                )
            if source_uom.uom_type != base_uom.uom_type:
                raise RecipeUomMismatchException(
                    f"Ingredient UOM {source_uom.symbol} is not compatible with {base_uom.symbol}"
                )
            if source_uom.uom_type == UomType.UNIT:
                if source_uom.id != base_uom.id:
                    raise RecipeUomMismatchException(
                        "UNIT ingredients must use their item's base UOM"
                    )
                quantity = line.quantity
            else:
                if source_uom.factor_to_base is None or base_uom.factor_to_base is None:
                    raise RecipeUomMismatchException("Ingredient UOM conversion factors are required")
                quantity = (
                    line.quantity
                    * Decimal(str(source_uom.factor_to_base))
                    / Decimal(str(base_uom.factor_to_base))
                )
            formula_lines.append(
                {
                    "component_item_id": line.ingredient_item_id,
                    "component_item_name": ingredient.name,
                    "quantity": quantity,
                    "uom_id": base_uom.id,
                    "uom_symbol": base_uom.symbol,
                }
            )

        return {
            "id": recipe.id,
            "version": recipe.version,
            "parent_item_id": recipe.beer_id,
            "parent_item_name": beer.name,
            "quantity": reference_in_beer_uom,
            "bom_uom_symbol": beer_uom.symbol,
            "lines": formula_lines,
        }
