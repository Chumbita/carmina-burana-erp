# ══════════════════════════════════════════════════════════════════════════════
# KEG CATALOG ENTITIES
# Client-defined lists used by the barrels module: states, locations and
# capacities. They share the same lifecycle (create, rename, soft delete).
# ══════════════════════════════════════════════════════════════════════════════

from dataclasses import dataclass
from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation
from typing import ClassVar, Optional


def _utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


@dataclass
class KegCatalogEntry:
    label: ClassVar[str] = "keg catalog entry"

    name: str = ""
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    deleted_at: Optional[datetime] = None
    is_active: bool = True
    id: Optional[int] = None

    def __post_init__(self):
        if self.created_at is None:
            self.created_at = _utcnow()
        self._validate()

    def _validate(self) -> None:
        self.name = (self.name or "").strip()
        if not self.name:
            raise ValueError(f"The {self.label} name is required.")

    def update(self, **changes) -> None:
        for field, value in changes.items():
            setattr(self, field, value)
        self.updated_at = _utcnow()
        self._validate()

    def reactivate(self, **changes) -> None:
        self.update(is_active=True, deleted_at=None, **changes)

    def deactivate(self) -> None:
        if not self.is_active:
            return
        now = _utcnow()
        self.is_active = False
        self.updated_at = now
        self.deleted_at = now


@dataclass
class KegState(KegCatalogEntry):
    label: ClassVar[str] = "keg state"

    # Kegs in a fillable state (e.g. "Listo para llenar") are offered when filling a lot.
    is_fillable: bool = False
    # Moving a keg to a closing state (e.g. "Sucio") closes the fill it holds (D7).
    closes_fill: bool = False


@dataclass
class KegLocation(KegCatalogEntry):
    label: ClassVar[str] = "keg location"
    KINDS: ClassVar[tuple[str, ...]] = ("own", "client", "event")

    kind: str = "own"

    def _validate(self) -> None:
        super()._validate()
        if self.kind not in self.KINDS:
            raise ValueError(f"Location kind must be one of {', '.join(self.KINDS)}.")


@dataclass
class KegCapacity(KegCatalogEntry):
    """The name is derived from the liters ("50 L"), so it stays unique per volume."""

    label: ClassVar[str] = "keg capacity"

    liters: Decimal = Decimal("0")

    def _validate(self) -> None:
        # Match the Numeric(6, 2) column, so the derived name equals what is stored.
        try:
            self.liters = Decimal(str(self.liters)).quantize(Decimal("0.01"))
        except InvalidOperation:
            raise ValueError("Capacity liters must be a number.") from None
        if not Decimal("0") < self.liters <= Decimal("1000"):
            raise ValueError("Capacity liters must be greater than 0 and at most 1000.")
        self.name = f"{self.liters.normalize():f} L"
        super()._validate()
