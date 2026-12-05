# ══════════════════════════════════════════════════════════════════════════════
# FILL KEGS
# Registers the kegs filled from a production lot, one keg per unit.
# ══════════════════════════════════════════════════════════════════════════════

from datetime import date
from decimal import Decimal
from typing import List

from src.domain.entities.keg import FillableLot, Keg, keg_code_prefix, keg_codes
from src.domain.entities.keg_catalog import KegCapacity, KegCatalogEntry, KegLocation, KegState
from src.domain.exceptions.keg_exceptions import (
    KegCatalogEntryNotFoundError,
    LotAlreadyFilledError,
    LotNotFillableError,
)
from src.domain.repositories.keg_catalog_repository import IKegCatalogRepository
from src.domain.repositories.keg_repository import IFillableLotReader, IKegRepository


async def _active_entry(
    repo: IKegCatalogRepository, entity_cls: type[KegCatalogEntry], entry_id: int
) -> KegCatalogEntry:
    entry = await repo.get_by_id(entry_id)
    if entry is None or not entry.is_active:
        raise KegCatalogEntryNotFoundError(entity_cls.label, entry_id)
    return entry


class ListFillableLotsUseCase:
    def __init__(self, lots: IFillableLotReader) -> None:
        self._lots = lots

    async def execute(self) -> List[FillableLot]:
        return await self._lots.list_unfilled()


class FillKegsUseCase:
    def __init__(
        self,
        kegs: IKegRepository,
        lots: IFillableLotReader,
        states: IKegCatalogRepository,
        locations: IKegCatalogRepository,
        capacities: IKegCatalogRepository,
    ) -> None:
        self._kegs = kegs
        self._lots = lots
        self._states = states
        self._locations = locations
        self._capacities = capacities

    async def execute(self, command: dict) -> List[Keg]:
        items = [item for item in command["items"] if item["quantity"] > 0]
        if not items:
            raise ValueError("At least one keg must be filled.")
        if command["transfer_date"] > date.today():
            raise ValueError("The transfer date cannot be in the future.")

        lot = await self._lots.get(command["lot_id"])
        if lot is None:
            raise LotNotFillableError(command["lot_id"])
        if await self._kegs.exists_for_lot(lot.lot_id):
            raise LotAlreadyFilledError(lot.lot_id)

        await _active_entry(self._states, KegState, command["state_id"])
        await _active_entry(self._locations, KegLocation, command["location_id"])
        capacity_ids = []
        liters = Decimal("0")
        for item in items:
            capacity = await _active_entry(self._capacities, KegCapacity, item["capacity_id"])
            capacity_ids += [item["capacity_id"]] * item["quantity"]
            liters += capacity.liters * item["quantity"]
        # Only comparable when production measured the lot in liters.
        if lot.uom_symbol == "L" and liters > lot.produced_quantity:
            raise ValueError(
                f"The kegs hold {liters.normalize():f} liters but the lot produced "
                f"{lot.produced_quantity.normalize():f} liters."
            )

        prefix = keg_code_prefix(lot.lot_code)
        start = await self._kegs.count_codes_with_prefix(prefix) + 1

        kegs = [
            Keg(
                code=code,
                lot_id=lot.lot_id,
                production_order_id=lot.production_order_id,
                capacity_id=capacity_id,
                state_id=command["state_id"],
                location_id=command["location_id"],
                transfer_date=command["transfer_date"],
            )
            for code, capacity_id in zip(keg_codes(prefix, len(capacity_ids), start), capacity_ids)
        ]
        return await self._kegs.add_many(kegs)
