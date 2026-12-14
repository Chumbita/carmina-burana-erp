# ══════════════════════════════════════════════════════════════════════════════
# PRODUCTION ORDER ENTITY
# ══════════════════════════════════════════════════════════════════════════════

from dataclasses import dataclass, field
from datetime import date, datetime
from decimal import Decimal
from typing import Optional

from src.domain.value_objects.production_order_status import ProductionOrderStatus


@dataclass
class ProductionConsumption:
    """
    Detalle de un ítem/lote consumido durante una producción.
    Registra el descuento de inventario al ejecutar la orden.
    No tiene vida propia fuera de su ProductionOrder.
    """

    item_id:   int
    lot_id:    int
    quantity:  Decimal
    created_at: datetime

    id: Optional[int] = None
    production_order_id: Optional[int] = None

    def __post_init__(self):
        self._validate()

    def _validate(self):
        if self.item_id is None:
            raise ValueError("item_id is required")
        if self.lot_id is None:
            raise ValueError("lot_id is required")
        if self.quantity is None or self.quantity <= Decimal("0"):
            raise ValueError("quantity must be greater than 0")


@dataclass
class ProductionOutput:
    """
    Detalle del ítem/lote generado como resultado de una producción.
    Registra el alta de inventario al completar la orden.
    No tiene vida propia fuera de su ProductionOrder.
    """

    item_id:   int
    lot_id:    int
    quantity:  Decimal
    created_at: datetime

    id: Optional[int] = None
    production_order_id: Optional[int] = None

    def __post_init__(self):
        self._validate()

    def _validate(self):
        if self.item_id is None:
            raise ValueError("item_id is required")
        if self.lot_id is None:
            raise ValueError("lot_id is required")
        if self.quantity is None or self.quantity <= Decimal("0"):
            raise ValueError("quantity must be greater than 0")


@dataclass
class ProductionOrder:
    """
    Cabecera de una orden de producción.
    Representa la ejecución de una BOM para producir un ítem.
    Aplica para cualquier ítem fabricable, incluyendo packaging.
    (embotellado, enlatado, barril).

    Flujo de estados:
        PLANNED → DONE
           ↘ CANCELLED
        Cualquier estado → DISCARDED (producción descartada)
    """

    item_id:          int
    bom_id:           Optional[int]
    planned_quantity: Decimal
    created_at:       datetime

    id: Optional[int] = None
    produced_quantity: Decimal         = Decimal("0")
    status:            ProductionOrderStatus = ProductionOrderStatus.PLANNED
    schedule_date:     Optional[date]  = None
    completed_at:      Optional[datetime] = None
    description:       Optional[str]   = None
    recipe_version_id: Optional[int] = None

    consumptions: list[ProductionConsumption] = field(default_factory=list)
    outputs:      list[ProductionOutput]      = field(default_factory=list)

    # ── Initialization & Validation ────────────────────────────────

    def __post_init__(self):
        self._validate()

    def _validate(self):
        if self.item_id is None:
            raise ValueError("item_id is required")

        if (self.bom_id is None) == (self.recipe_version_id is None):
            raise ValueError("Exactly one of bom_id or recipe_version_id is required")

        if self.planned_quantity is None or self.planned_quantity <= Decimal("0"):
            raise ValueError("planned_quantity must be greater than 0")

        if not isinstance(self.status, ProductionOrderStatus):
            raise ValueError(f"Invalid status: {self.status}")

    # ── State Transitions ──────────────────────────────────────────

    def complete(self, produced_quantity: Decimal, completed_at: datetime) -> None:
        """
        PLANNED → DONE.
        Se llama al cerrar la orden: se crea el lote de output
        y se acredita el inventario del producto terminado.
        """
        if self.status != ProductionOrderStatus.PLANNED:
            raise ValueError(f"Cannot complete order in status '{self.status}'")

        if produced_quantity is None or produced_quantity <= Decimal("0"):
            raise ValueError("produced_quantity must be greater than 0")

        self.produced_quantity = produced_quantity
        self.completed_at = completed_at
        self.status = ProductionOrderStatus.DONE

    def cancel(self) -> None:
        """
        PLANNED → CANCELLED.
        """
        if self.status != ProductionOrderStatus.PLANNED:
            raise ValueError(f"Cannot cancel order in status '{self.status}'")
        self.status = ProductionOrderStatus.CANCELLED

    def discard(self) -> None:
        """
        DONE → DISCARDED.
        Operación de descarte administrativo. Solo se permite descartar
        una orden que ya fue completada (DONE).
        """
        if self.status != ProductionOrderStatus.DONE:
            raise ValueError(f"Cannot discard order in status '{self.status}'")
        self.status = ProductionOrderStatus.DISCARDED
