# ══════════════════════════════════════════════════════════════════════════════
# DTOs - PRODUCTION ORDER
# ══════════════════════════════════════════════════════════════════════════════

from dataclasses import dataclass
from datetime import date, datetime
from decimal import Decimal
from typing import Optional


@dataclass
class CreateProductionOrderCommand:
    """Comando para crear una orden de producción."""
    item_id: int
    bom_id: Optional[int]
    planned_quantity: Decimal
    recipe_version_id: Optional[int] = None
    schedule_date: Optional[date] = None
    description: Optional[str] = None

@dataclass
class CompleteProductionOrderCommand:
    """
    Comando para completar una orden de producción.
    Incluye los datos del lote de output que se va a crear.
    """
    produced_quantity: Decimal
    lot_code: str
    unit_cost: Decimal
    production_date: Optional[date] = None
    expiration_date: Optional[date] = None

@dataclass
class CancelProductionOrderCommand:
    """Comando para cancelar una orden de producción."""
    order_id: int

@dataclass
class DiscardProductionOrderCommand:
    """Comando para descartar una orden de producción."""
    order_id: int
    description: Optional[str] = None

@dataclass
class ProductionOrderResponse:
    """DTO de respuesta para una orden de producción."""
    id: int
    item_id: int
    bom_id: Optional[int]
    planned_quantity: Decimal
    produced_quantity: Decimal
    status: str
    schedule_date: Optional[date]
    description: Optional[str]
    created_at: datetime
    completed_at: Optional[datetime]
    recipe_version_id: Optional[int] = None
