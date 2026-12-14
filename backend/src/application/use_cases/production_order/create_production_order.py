# ══════════════════════════════════════════════════════════════════════════════
# CASO DE USO: CREAR ORDEN DE PRODUCCIÓN
# ══════════════════════════════════════════════════════════════════════════════

from datetime import datetime, timezone
from decimal import Decimal

from src.domain.entities.production_order import ProductionOrder
from src.domain.repositories.production_order_repository import IProductionOrderRepository
from src.domain.repositories.bom_repository import IBomRepository
from src.domain.exceptions.production_exceptions import (
    BomNotFoundException,
    BomNotActiveException,
)
from src.domain.exceptions.recipe_exceptions import (
    RecipeNotFoundException,
    RecipeVersionNotActiveException,
)


class CreateProductionOrderUseCase:
    """
    Crea una orden de producción en estado PLANNED.

    FLUJO:
        1. Verificar que la BOM existe y está activa.
        2. Construir la entidad ProductionOrder.
        3. Persistir.
        4. Retornar la entidad con su ID asignado.
    """

    def __init__(
        self,
        production_order_repository: IProductionOrderRepository,
        bom_repository: IBomRepository,
        recipe_repository=None,
    ) -> None:
        self._production_order_repository = production_order_repository
        self._bom_repository = bom_repository
        self._recipe_repository = recipe_repository

    async def execute(
        self,
        item_id: int,
        bom_id: int | None,
        planned_quantity: Decimal,
        recipe_version_id: int | None = None,
        schedule_date=None,
        description: str = None,
    ) -> ProductionOrder:

        if (bom_id is None) == (recipe_version_id is None):
            raise ValueError("Exactly one of bom_id or recipe_version_id is required")

        if recipe_version_id is not None:
            if self._recipe_repository is None:
                raise ValueError("Recipe repository is not configured")
            recipe = await self._recipe_repository.get_by_id(
                recipe_version_id, for_update=True
            )
            if recipe is None:
                raise RecipeNotFoundException(recipe_version_id)
            if not recipe.is_active:
                raise RecipeVersionNotActiveException(recipe_version_id)
            if recipe.beer_id != item_id:
                raise ValueError("item_id must match recipe beer_id")
        else:
            bom = await self._bom_repository.get_by_id(bom_id)
            if bom is None:
                raise BomNotFoundException(bom_id)
            if not bom.is_active:
                raise BomNotActiveException(bom_id)
            if bom.parent_item_id != item_id:
                raise ValueError("item_id must match BOM parent_item_id")

        # 2. Construir entidad
        order = ProductionOrder(
            item_id=item_id,
            bom_id=bom_id,
            recipe_version_id=recipe_version_id,
            planned_quantity=planned_quantity,
            schedule_date=schedule_date,
            description=description,
            created_at=datetime.now(timezone.utc).replace(tzinfo=None),
        )

        # 3. Persistir
        return await self._production_order_repository.add(order)