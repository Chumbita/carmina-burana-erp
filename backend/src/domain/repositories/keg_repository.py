# ════════════════════════════════════════════════════════════════════════
# KEG REPOSITORY INTERFACES
# ════════════════════════════════════════════════════════════════════════

from typing import List, Optional, Protocol

from src.domain.entities.keg import FillableLot, Keg


class IKegRepository(Protocol):

    async def exists_for_lot(self, lot_id: int) -> bool:
        ...

    async def add_many(self, kegs: List[Keg]) -> List[Keg]:
        ...

    async def count_codes_with_prefix(self, prefix: str) -> int:
        """Kegs whose code is `<prefix>-...`; lots of different items can share a lot code."""
        ...


class IFillableLotReader(Protocol):
    """Read-only view over production: lots of DONE orders."""

    async def get(self, lot_id: int) -> Optional[FillableLot]:
        """Locks the lot until the transaction ends, so two fills of it run one after the other."""
        ...

    async def list_unfilled(self) -> List[FillableLot]:
        """DONE lots without kegs yet, newest first."""
        ...
