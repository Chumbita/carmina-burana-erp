# ══════════════════════════════════════════════════════════════════════════════
# KEG ENTITIES
# A keg is one physical unit of the fleet. Its code is fixed for life; the lot
# it holds changes with every fill.
# ══════════════════════════════════════════════════════════════════════════════

from dataclasses import dataclass, field
from datetime import datetime, timezone
from decimal import Decimal
from typing import Optional


def _utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def keg_code(number: int) -> str:
    """Fixed fleet code: global sequence `B-001`, `B-002`… (decision D8)."""
    return f"B-{number:03d}"


@dataclass
class Keg:
    code: str
    capacity_id: int
    state_id: int
    location_id: int
    is_active: bool = True
    created_at: datetime = field(default_factory=_utcnow)
    updated_at: Optional[datetime] = None
    id: Optional[int] = None

    def change_state(self, state_id: int) -> None:
        self.state_id = state_id
        self.updated_at = _utcnow()


@dataclass(frozen=True)
class FillableLot:
    """A lot produced by a DONE production order, the only kind that can be filled."""

    lot_id: int
    lot_code: str
    production_order_id: int
    item_name: str
    produced_quantity: Decimal
    uom_symbol: str
