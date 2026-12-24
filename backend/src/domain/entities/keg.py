# ══════════════════════════════════════════════════════════════════════════════
# KEG ENTITIES
# A keg is one physical unit of the fleet. Its code is fixed for life; the lot
# it holds changes with every fill.
# ══════════════════════════════════════════════════════════════════════════════

from dataclasses import dataclass, field
from datetime import date, datetime, timezone
from decimal import Decimal
from math import gcd
from typing import Dict, List, Optional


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

    def move(self, user_id: int, state_id: int, location_id: int, emptied: bool = False) -> "KegMovement":
        """Moves the keg and returns the movement to record in its history."""
        movement = KegMovement(
            self.id, user_id, self.state_id, state_id, self.location_id, location_id, emptied
        )
        self.state_id = state_id
        self.location_id = location_id
        self.updated_at = movement.created_at
        return movement


@dataclass
class KegMovement:
    """One change of a keg's state or location, by a user. Append-only (S4).
    `emptied`: the change closed the fill the keg held."""

    keg_id: int
    user_id: int
    from_state_id: int
    to_state_id: int
    from_location_id: int
    to_location_id: int
    emptied: bool = False
    created_at: datetime = field(default_factory=_utcnow)
    id: Optional[int] = None


@dataclass
class KegFill:
    """One fill of one keg with one lot. Append-only: emptying closes it, nothing deletes it."""

    keg_id: int
    lot_id: int
    production_order_id: int
    transfer_date: date
    emptied_at: Optional[datetime] = None
    created_at: datetime = field(default_factory=_utcnow)
    id: Optional[int] = None


@dataclass(frozen=True)
class KegFillRecord:
    """A fill as shown in the keg's card: the lot, its beer and dates."""

    id: int
    lot_id: int
    lot_code: str
    production_order_id: int
    beer_name: str
    style: Optional[str]
    production_date: Optional[datetime]
    expiration_date: Optional[datetime]
    transfer_date: date
    emptied_at: Optional[datetime]
    created_at: datetime


@dataclass(frozen=True)
class KegMovementRecord:
    id: int
    user_name: str
    from_state: str
    to_state: str
    from_location: str
    to_location: str
    emptied: bool
    created_at: datetime


@dataclass(frozen=True)
class KegDetail:
    """The keg's card: names of its catalogs (even deactivated ones) and its history, newest first."""

    id: int
    code: str
    is_active: bool
    capacity_id: int
    capacity_name: str
    state_id: int
    state_name: str
    location_id: int
    location_name: str
    fills: List[KegFillRecord]
    movements: List[KegMovementRecord]

    @property
    def current(self) -> Optional[KegFillRecord]:
        """The lot the keg holds now, if any."""
        return next((fill for fill in self.fills if fill.emptied_at is None), None)


@dataclass(frozen=True)
class KegLabel:
    """What the printed label of a filled keg says: its fixed code and the lot it holds now (S3)."""

    code: str
    capacity_name: str
    lot_id: int
    lot_code: str
    beer_name: str
    style: Optional[str]
    production_date: Optional[datetime]
    expiration_date: Optional[datetime]
    transfer_date: date


@dataclass(frozen=True)
class FillableLot:
    """A lot produced by a DONE production order, the only kind that can be filled."""

    lot_id: int
    lot_code: str
    production_order_id: int
    item_name: str
    produced_quantity: Decimal
    uom_symbol: str


@dataclass(frozen=True)
class KegFillLine:
    """One capacity of the fill plan: its available kegs (in the order they are assigned) and the recommendation."""

    capacity_id: int
    liters: Decimal
    available_codes: List[str]
    recommended: int


@dataclass(frozen=True)
class KegFillPlan:
    lot: FillableLot
    lines: List[KegFillLine]


def _centiliters(liters: Decimal) -> int:
    return int(liters * 100)


def recommend_kegs(liters: Decimal, available: Dict[Decimal, int]) -> Dict[Decimal, int]:
    """Kegs per capacity for `liters`: the most liters without going over, then the fewest
    kegs, then the biggest kegs. Never more kegs than `available` (S2)."""
    capacities = sorted(available, reverse=True)
    result = {capacity: 0 for capacity in capacities}
    if not capacities:
        return result

    step = 0
    for capacity in capacities:
        step = gcd(step, _centiliters(capacity))
    target = _centiliters(liters) // step

    # best[total] = (kegs, counts by capacity); totals are in `step` units.
    best: Dict[int, tuple] = {0: (0, ())}
    for capacity in capacities:
        size = _centiliters(capacity) // step
        nxt: Dict[int, tuple] = {}
        for total, (kegs, counts) in best.items():
            for n in range(min(available[capacity], (target - total) // size) + 1):
                key = total + n * size
                candidate = (kegs + n, counts + (n,))
                current = nxt.get(key)
                # Fewer kegs wins; on a tie, more of the bigger kegs (compared first) wins.
                if current is None or (candidate[0], [-c for c in candidate[1]]) < (current[0], [-c for c in current[1]]):
                    nxt[key] = candidate
        best = nxt

    _, counts = best[max(best)]
    return dict(zip(capacities, counts))
