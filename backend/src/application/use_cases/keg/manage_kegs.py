# ══════════════════════════════════════════════════════════════════════════════
# KEG FLEET USE CASES
# Registering physical kegs, listing them, their card, and moving them between
# states and locations. Every move is recorded with its user (S4).
# ══════════════════════════════════════════════════════════════════════════════

from typing import List

from src.domain.entities.keg import Keg, KegDetail, KegLabel, keg_code
from src.domain.entities.keg_catalog import KegCapacity, KegCatalogEntry, KegLocation, KegState
from src.domain.exceptions.keg_exceptions import KegCatalogEntryNotFoundError, KegNotFoundError
from src.domain.repositories.keg_catalog_repository import IKegCatalogRepository
from src.domain.repositories.keg_repository import IKegRepository
from src.shared.pagination import Page, PaginationParams

MAX_KEGS_PER_REQUEST = 500


async def active_entry(
    repo: IKegCatalogRepository, entity_cls: type[KegCatalogEntry], entry_id: int
) -> KegCatalogEntry:
    """A catalog entry that can still be chosen; inactive ones count as missing."""
    entry = await repo.get_by_id(entry_id)
    if entry is None or not entry.is_active:
        raise KegCatalogEntryNotFoundError(entity_cls.label, entry_id)
    return entry


class RegisterKegsUseCase:
    def __init__(
        self,
        kegs: IKegRepository,
        states: IKegCatalogRepository,
        locations: IKegCatalogRepository,
        capacities: IKegCatalogRepository,
    ) -> None:
        self._kegs = kegs
        self._states = states
        self._locations = locations
        self._capacities = capacities

    async def execute(self, command: dict) -> List[Keg]:
        quantity = command["quantity"]
        if not 1 <= quantity <= MAX_KEGS_PER_REQUEST:
            raise ValueError(f"The quantity must be between 1 and {MAX_KEGS_PER_REQUEST}.")

        await active_entry(self._capacities, KegCapacity, command["capacity_id"])
        await active_entry(self._states, KegState, command["state_id"])
        await active_entry(self._locations, KegLocation, command["location_id"])

        # shortcut: two registrations at the same time can pick the same codes; the unique
        # index rejects the second one. Use a sequence if registrations become concurrent.
        start = await self._kegs.last_code_number() + 1
        kegs = [
            Keg(
                code=keg_code(number),
                capacity_id=command["capacity_id"],
                state_id=command["state_id"],
                location_id=command["location_id"],
            )
            for number in range(start, start + quantity)
        ]
        return await self._kegs.add_many(kegs)


class ListKegsUseCase:
    def __init__(self, kegs: IKegRepository) -> None:
        self._kegs = kegs

    async def execute(self, filters: dict, params: PaginationParams) -> Page[Keg]:
        kegs, total = await self._kegs.list_page(offset=params.offset, limit=params.limit, **filters)
        return Page(items=kegs, total_items=total, params=params)


class ChangeKegsStateUseCase:
    def __init__(self, kegs: IKegRepository, states: IKegCatalogRepository) -> None:
        self._kegs = kegs
        self._states = states

    async def execute(self, command: dict, user_id: int) -> List[Keg]:
        state = await active_entry(self._states, KegState, command["state_id"])

        keg_ids = list(dict.fromkeys(command["keg_ids"]))
        kegs = await self._kegs.get_by_ids(keg_ids, lock=True)
        found = {keg.id for keg in kegs}
        missing = [keg_id for keg_id in keg_ids if keg_id not in found]
        if missing:
            raise KegNotFoundError(missing[0])

        # Kegs already in that state do not move, so they get no movement.
        moving = [keg for keg in kegs if keg.state_id != state.id]
        holding = await self._kegs.open_fill_keg_ids([keg.id for keg in moving]) if state.closes_fill else set()
        movements = [keg.move(user_id, state.id, keg.location_id, emptied=keg.id in holding) for keg in moving]
        await self._kegs.save_movements(moving, movements)
        return kegs


class GetKegDetailUseCase:
    def __init__(self, kegs: IKegRepository) -> None:
        self._kegs = kegs

    async def execute(self, code: str) -> KegDetail:
        detail = await self._kegs.get_detail(code)
        if detail is None:
            raise KegNotFoundError(code)
        return detail


class ListKegLabelsUseCase:
    def __init__(self, kegs: IKegRepository) -> None:
        self._kegs = kegs

    async def execute(self) -> List[KegLabel]:
        return await self._kegs.list_labels()


class MoveKegUseCase:
    """Changes one keg's state and/or location from its card. Moving it to a closing state,
    or marking it empty, closes the fill it holds (S4.5)."""

    def __init__(self, kegs: IKegRepository, states: IKegCatalogRepository, locations: IKegCatalogRepository) -> None:
        self._kegs = kegs
        self._states = states
        self._locations = locations

    async def execute(self, code: str, command: dict, user_id: int) -> KegDetail:
        # Locked first: a concurrent move waits here and then starts from this one's result.
        keg = await self._kegs.get_by_code(code, lock=True)
        if keg is None:
            raise KegNotFoundError(code)
        state = await active_entry(self._states, KegState, command["state_id"])
        location = await active_entry(self._locations, KegLocation, command["location_id"])

        emptied = command.get("emptied", False)
        holds_lot = keg.id in await self._kegs.open_fill_keg_ids([keg.id])
        if emptied and not holds_lot:
            raise ValueError(f"The keg {code} holds no lot to empty.")
        if not emptied and (state.id, location.id) == (keg.state_id, keg.location_id):
            raise ValueError(f"The keg {code} is already in that state and location.")

        movement = keg.move(user_id, state.id, location.id, emptied=holds_lot and (emptied or state.closes_fill))
        await self._kegs.save_movements([keg], [movement])
        return await self._kegs.get_detail(code)
