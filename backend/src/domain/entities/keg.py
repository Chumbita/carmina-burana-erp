# ══════════════════════════════════════════════════════════════════════════════
# KEG ENTITIES
# A keg is one physical unit filled from a production lot.
# ══════════════════════════════════════════════════════════════════════════════

import re
from dataclasses import dataclass, field
from datetime import date, datetime, timezone
from decimal import Decimal
from typing import List, Optional


def keg_code_prefix(lot_code: str) -> str:
    """Lot code reduced to letters, digits and dashes, so the keg code fits in a URL (QR)."""
    return re.sub(r"[^A-Za-z0-9]+", "-", lot_code).strip("-")


def keg_codes(prefix: str, count: int, start: int = 1) -> List[str]:
    """Temporary ID per fill cycle: `<prefix>-NN` (decision D1 is still open)."""
    return [f"{prefix}-{n:02d}" for n in range(start, start + count)]


@dataclass
class Keg:
    code: str
    lot_id: int
    production_order_id: int
    capacity_id: int
    state_id: int
    location_id: int
    transfer_date: date
    created_at: datetime = field(
        default_factory=lambda: datetime.now(timezone.utc).replace(tzinfo=None)
    )
    id: Optional[int] = None


@dataclass(frozen=True)
class FillableLot:
    """A lot produced by a DONE production order, the only kind that can be filled."""

    lot_id: int
    lot_code: str
    production_order_id: int
    item_name: str
    produced_quantity: Decimal
    uom_symbol: str
