# ══════════════════════════════════════════════════════════════════════════════
# CASO DE USO: ACTUALIZAR ORDEN DE PRODUCCIÓN PLANIFICADA
# ══════════════════════════════════════════════════════════════════════════════

from decimal import Decimal

from src.domain.entities.production_order import ProductionOrder
from src.domain.repositories.production_order_repository import IProductionOrderRepository
from src.domain.repositories.bom_repository import IBomRepository
from src.domain.repositories.inventory_balance_repository import IInventoryBalanceRepository
from src.domain.repositories.inventory_lot_repository import IInventoryLotRepository
from src.domain.repositories.inventory_transaction_repository import IInventoryTransactionRepository
from src.domain.services.audit_log_service import AuditLogService
from src.domain.services.production_stock_service import ProductionStockService
from src.domain.value_objects.production_order_status import ProductionOrderStatus
from src.domain.exceptions.production_exceptions import (
    ProductionOrderNotFoundException,
    ProductionOrderCannotBeUpdatedException,
)
from src.domain.repositories.recipe_repository import IRecipeRepository
from src.domain.repositories.item_repository import IItemRepostory
from src.domain.repositories.uom_repository import IUomRepository
from src.application.use_cases.production_order.production_formula_resolver import ProductionFormulaResolver


class UpdateProductionOrderUseCase:
    """
    Actualiza los campos editables de una orden de producción en estado PLANNED:
    cantidad planificada y/o fecha programada.

    Mismas reglas de validación que la creación:
        - planned_quantity: obligatoria, debe ser > 0.
        - schedule_date: obligatoria, debe ser una fecha válida.

    FLUJO (si cambia la cantidad planificada):
        1. Obtener la orden y verificar que esté en PLANNED.
        2. Obtener la BOM detallada.
        3. Liberar las reservas tomadas por la cantidad anterior.
        4. Verificar stock suficiente para la nueva cantidad.
        5. Reservar stock por la nueva cantidad (FEFO).
        6. Persistir los cambios.
    """

    def __init__(
        self,
        production_order_repository: IProductionOrderRepository,
        bom_repository: IBomRepository,
        balance_repository: IInventoryBalanceRepository,
        lot_repository: IInventoryLotRepository,
        transaction_repository: IInventoryTransactionRepository,
        audit_log_service: AuditLogService | None = None,
        recipe_repository: IRecipeRepository | None = None,
        item_repository: IItemRepostory | None = None,
        uom_repository: IUomRepository | None = None,
    ) -> None:
        self._production_order_repository = production_order_repository
        self._bom_repository = bom_repository
        self._formula_resolver = ProductionFormulaResolver(
            bom_repository, recipe_repository, item_repository, uom_repository
        )
        self._stock_service = ProductionStockService(
            balance_repository, lot_repository, transaction_repository
        )
        self._audit_log_service = audit_log_service

    async def execute(
        self,
        order_id: int,
        planned_quantity: Decimal = None,
        schedule_date=None,
        user_id: int | None = None,
    ) -> ProductionOrder:

        # 1. Obtener la orden y verificar estado
        order = await self._production_order_repository.get_by_id(order_id, for_update=True)
        if order is None:
            raise ProductionOrderNotFoundException(order_id)

        if order.status != ProductionOrderStatus.PLANNED:
            raise ProductionOrderCannotBeUpdatedException(
                order_id, order.status.value
            )

        # 2. Validaciones (mismas que creación)
        if planned_quantity is not None:
            if planned_quantity <= 0:
                raise ValueError("La cantidad planificada debe ser mayor a 0")

        if schedule_date is None:
            raise ValueError("La fecha programada es requerida")

        new_quantity = (
            Decimal(str(planned_quantity)) if planned_quantity is not None else None
        )
        quantity_changed = (
            new_quantity is not None and new_quantity != order.planned_quantity
        )

        old_quantity = order.planned_quantity
        old_schedule_date = order.schedule_date

        # 3-5. Ajuste de reservas si cambia la cantidad planificada
        uom_symbol = None
        if quantity_changed:
            bom = await self._formula_resolver.resolve_for_order(order)

            await self._stock_service.release_reservations(
                bom=bom,
                order_id=order.id,
                planned_quantity=order.planned_quantity,
            )
            await self._stock_service.verify_stock(
                bom=bom,
                planned_quantity=new_quantity,
                order_id=order.id,
            )
            await self._stock_service.reserve_stock(
                bom=bom,
                planned_quantity=new_quantity,
            )
            order.planned_quantity = new_quantity
            uom_symbol = bom["bom_uom_symbol"]

        # 6. Aplicar el resto de los cambios y persistir
        if schedule_date is not None:
            order.schedule_date = schedule_date

        saved_order = await self._production_order_repository.save(order)

        # 7. Registrar auditoría solo de los campos que cambiaron
        if self._audit_log_service is not None:
            old_data = {}
            new_data = {}
            if quantity_changed and order.planned_quantity != old_quantity:
                old_data["planned_quantity"] = float(old_quantity) if old_quantity else None
                new_data["planned_quantity"] = float(order.planned_quantity) if order.planned_quantity else None
                if uom_symbol:
                    old_data["uom_symbol"] = uom_symbol
                    new_data["uom_symbol"] = uom_symbol
            if order.schedule_date != old_schedule_date:
                old_data["schedule_date"] = str(old_schedule_date) if old_schedule_date else None
                new_data["schedule_date"] = str(order.schedule_date) if order.schedule_date else None
            if old_data:
                await self._audit_log_service.log_production_order_update(
                    entity_id=order.id,
                    old_data=old_data,
                    new_data=new_data,
                    user_id=user_id,
                )

        return saved_order
