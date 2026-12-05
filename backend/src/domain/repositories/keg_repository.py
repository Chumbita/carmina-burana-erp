# ════════════════════════════════════════════════════════════════════════
# KEG REPOSITORY INTERFACES
# ════════════════════════════════════════════════════════════════════════

from typing import List, Optional, Protocol, Tuple

from src.domain.entities.keg import FillableLot, Keg, KegFill


class IKegRepository(Protocol):

    async def last_code_number(self) -> int:
        """Highest number among every keg code ever issued (0 when none), active or not."""
        ...

    async def add_many(self, kegs: List[Keg]) -> List[Keg]:
        ...

    async def list(
        self,
        capacity_id: Optional[int] = None,
        state_id: Optional[int] = None,
        available: bool = False,
    ) -> List[Keg]:
        """Active kegs ordered by code. `available`: fillable state and no open fill."""
        ...

    async def list_page(
        self,
        offset: int,
        limit: int,
        capacity_id: Optional[int] = None,
        state_id: Optional[int] = None,
        available: bool = False,
    ) -> Tuple[List[Keg], int]:
        """One page of `list` plus the total of kegs matching the filters."""
        ...

    async def get_by_ids(self, keg_ids: List[int]) -> List[Keg]:
        """Active kegs among the given ids; missing or inactive ones are left out."""
        ...

    async def save_states(self, kegs: List[Keg]) -> List[Keg]:
        """Persists only the state change of the active kegs, never other fields; returns the saved ones."""
        ...

    async def lot_has_fills(self, lot_id: int) -> bool:
        ...

    async def save_fills(self, kegs: List[Keg], fills: List[KegFill]) -> List[Keg]:
        """Saves the kegs' new state and location and opens their fills.
        Raises KegsTakenError when one of the kegs already has an open fill or is no longer active."""
        ...


class IFillableLotReader(Protocol):
    """Read-only view over production: lots of DONE orders."""

    async def get(self, lot_id: int, lock: bool = False) -> Optional[FillableLot]:
        """With `lock`, the lot stays locked until the transaction ends, so two fills of it run one after the other."""
        ...

    async def list_unfilled(self) -> List[FillableLot]:
        """DONE lots without fills yet, newest first."""
        ...
