from typing import Optional, Protocol
from dataclasses import dataclass, field
from datetime import date, datetime
from decimal import Decimal

from src.domain.entities.supply_entry import SupplyEntryOrder, SupplyEntryLine


class ISupplyEntryRepository(Protocol):

    async def add_order(self, order: SupplyEntryOrder) -> SupplyEntryOrder:
        ...

    async def add_line(self, line: SupplyEntryLine, supply_entry_id: int) -> None:
        ...

    async def find_by_id(
        self, entry_id: int, for_update: bool = False
    ) -> Optional["SupplyEntryDetailData"]:
        ...

    async def find_all(
        self,
        supplier_id: Optional[int] = None,
        date_from: Optional[date] = None,
        date_to: Optional[date] = None,
        search: Optional[str] = None,
        offset: Optional[int] = None,
        limit: Optional[int] = None,
    ) -> tuple[list["SupplyEntryListItemData"], int]:
        ...

    async def set_cancelled(
        self, order_id: int, canceled_at: datetime, reason: Optional[str] = None
    ) -> None:
        ...

    async def update_order(self, order: SupplyEntryOrder) -> None:
        ...

    async def update_line(self, line: SupplyEntryLine) -> None:
        ...

    async def delete_line(self, line_id: int) -> None:
        ...

    async def get_line_by_id(self, line_id: int) -> Optional[SupplyEntryLine]:
        ...


# ═══════════════════════════════════════════════════
# Raw query result types  —  devueltos por find_by_id
# ═══════════════════════════════════════════════════

@dataclass
class SupplyEntryLineDetailData:
    item_id: int
    item_name: str
    brand_name: Optional[str] = None
    quantity: Decimal = Decimal("0")
    unit_cost: Decimal = Decimal("0")
    expiration_date: Optional[datetime] = None
    lot_code: Optional[str] = None
    lot_id: Optional[int] = None  # legacy: holds supply_entry_line.id, kept for the API response
    comment: Optional[str] = None
    line_id: Optional[int] = None  # supply_entry_line.id


@dataclass
class SupplyEntryDetailData:
    id: int
    document_number: str
    supplier_id: Optional[int] = None
    supplier_name: Optional[str] = None
    supplier_phone: Optional[str] = None
    entry_date: Optional[datetime] = None
    description: Optional[str] = None
    cancellation_reason: Optional[str] = None
    status: Optional[str] = None
    created_at: Optional[datetime] = None
    canceled_at: Optional[datetime] = None
    lines: list[SupplyEntryLineDetailData] = field(default_factory=list)


# ═══════════════════════════════════════════════════
# Raw query result types  —  devueltos por find_all
# ═══════════════════════════════════════════════════

@dataclass
class SupplyEntryListItemData:
    id: int
    document_number: str
    supplier_id: Optional[int] = None
    supplier_name: Optional[str] = None
    entry_date: Optional[datetime] = None
    description: Optional[str] = None
    cancellation_reason: Optional[str] = None
    status: Optional[str] = None
    created_at: Optional[datetime] = None
    canceled_at: Optional[datetime] = None
    items_count: int = 0
    total_cost: Decimal = Decimal("0")
