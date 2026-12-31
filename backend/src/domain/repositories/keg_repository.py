# ════════════════════════════════════════════════════════════════════════
# KEG REPOSITORY INTERFACES
# ════════════════════════════════════════════════════════════════════════

from typing import List, Optional, Protocol, Set, Tuple

from src.domain.entities.keg import FillableLot, Keg, KegDetail, KegFill, KegLabel, KegMovement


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

    async def get_by_ids(self, keg_ids: List[int], lock: bool = False) -> List[Keg]:
        """Active kegs among the given ids, ordered by id; missing or inactive ones are left out.
        With `lock`, the rows stay locked until the transaction ends and are read fresh."""
        ...

    async def get_by_code(self, code: str, lock: bool = False) -> Optional[Keg]:
        """The active keg with that code. `lock` as in `get_by_ids`."""
        ...

    async def get_detail(self, code: str) -> Optional[KegDetail]:
        """The keg's card, active or not."""
        ...

    async def list_labels(self) -> List[KegLabel]:
        """One label per active keg that holds a lot; newest lots first, then by keg."""
        ...

    async def open_fill_keg_ids(self, keg_ids: List[int]) -> Set[int]:
        """Ids among `keg_ids` of the kegs that hold a lot."""
        ...

    async def save_movements(self, kegs: List[Keg], movements: List[KegMovement]) -> List[Keg]:
        """Saves the kegs' state and location, closes the open fill of every `emptied` movement
        and appends the movements. The kegs must have been read with `lock`."""
        ...

    async def lot_has_fills(self, lot_id: int) -> bool:
        ...

    async def save_fills(self, kegs: List[Keg], fills: List[KegFill], movements: List[KegMovement]) -> List[Keg]:
        """Locks the kegs, saves their new state and location, opens their fills and appends the movements.
        Raises KegsTakenError when one of the kegs already has an open fill, is no longer active, or is
        no longer in the state and location it had when listed (the movements' `from_*`)."""
        ...


class IFillableLotReader(Protocol):
    """Read-only view over production: lots of DONE orders."""

    async def get(self, lot_id: int, lock: bool = False) -> Optional[FillableLot]:
        """With `lock`, the lot stays locked until the transaction ends, so two fills of it run one after the other."""
        ...

    async def list_unfilled(self) -> List[FillableLot]:
        """DONE lots without fills yet, newest first."""
        ...
