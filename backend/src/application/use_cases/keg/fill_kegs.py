# ══════════════════════════════════════════════════════════════════════════════
# FILL KEGS
# Filling assigns available kegs of the fleet to a lot of a DONE production
# order. It never creates kegs and never changes the lot (S2).
# ══════════════════════════════════════════════════════════════════════════════

from collections import defaultdict
from datetime import date
from decimal import Decimal
from typing import List

from src.application.use_cases.keg.manage_kegs import active_entry
from src.domain.entities.keg import FillableLot, Keg, KegFill, KegFillLine, KegFillPlan, recommend_kegs
from src.domain.entities.keg_catalog import KegCapacity, KegLocation, KegState
from src.domain.exceptions.keg_exceptions import LotAlreadyFilledError, LotNotFillableError, NotEnoughKegsError
from src.domain.repositories.keg_catalog_repository import IKegCatalogRepository
from src.domain.repositories.keg_repository import IFillableLotReader, IKegRepository


async def _fillable_lot(
    kegs: IKegRepository, lots: IFillableLotReader, lot_id: int, lock: bool = False
) -> FillableLot:
    lot = await lots.get(lot_id, lock=lock)
    if lot is None:
        raise LotNotFillableError(lot_id)
    if await kegs.lot_has_fills(lot.lot_id):
        raise LotAlreadyFilledError(lot.lot_id)
    return lot


def _in_liters(lot: FillableLot) -> bool:
    # Liters can only be compared when production measured the lot in liters.
    # shortcut: only liters are compared; a lot measured in ml or hl gets no cap and no recommendation. Convert with the UoM factor if production starts using them.
    return lot.uom_symbol.strip().casefold() == "l"


class ListFillableLotsUseCase:
    def __init__(self, lots: IFillableLotReader) -> None:
        self._lots = lots

    async def execute(self) -> List[FillableLot]:
        return await self._lots.list_unfilled()


class RecommendKegFillUseCase:
    def __init__(self, kegs: IKegRepository, lots: IFillableLotReader, capacities: IKegCatalogRepository) -> None:
        self._kegs = kegs
        self._lots = lots
        self._capacities = capacities

    async def execute(self, lot_id: int) -> KegFillPlan:
        lot = await _fillable_lot(self._kegs, self._lots, lot_id)

        codes = defaultdict(list)
        for keg in await self._kegs.list(available=True):
            codes[keg.capacity_id].append(keg.code)

        capacities = sorted(
            (c for c in await self._capacities.get_all() if c.is_active), key=lambda c: c.liters, reverse=True
        )
        liters = lot.produced_quantity if _in_liters(lot) else Decimal("0")
        recommended = recommend_kegs(liters, {c.liters: len(codes[c.id]) for c in capacities})

        return KegFillPlan(
            lot=lot,
            lines=[KegFillLine(c.id, c.liters, codes[c.id], recommended[c.liters]) for c in capacities],
        )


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

    async def execute(self, command: dict, user_id: int) -> List[Keg]:
        # The same capacity sent twice adds up; picking it twice would reuse the same kegs.
        quantities = defaultdict(int)
        for item in command["items"]:
            quantities[item["capacity_id"]] += item["quantity"]
        items = [{"capacity_id": c, "quantity": q} for c, q in quantities.items() if q > 0]
        if not items:
            raise ValueError("At least one keg must be filled.")
        if command["transfer_date"] > date.today():
            raise ValueError("The transfer date cannot be in the future.")

        # Locks the lot, so two fills of it run one after the other.
        lot = await _fillable_lot(self._kegs, self._lots, command["lot_id"], lock=True)
        await active_entry(self._states, KegState, command["state_id"])
        await active_entry(self._locations, KegLocation, command["location_id"])

        chosen: List[Keg] = []
        liters = Decimal("0")
        for item in items:
            capacity = await active_entry(self._capacities, KegCapacity, item["capacity_id"])
            available = await self._kegs.list(capacity_id=capacity.id, available=True)
            if len(available) < item["quantity"]:
                raise NotEnoughKegsError(capacity.liters, item["quantity"], len(available))
            # Same order as the recommendation, so normally these are the codes it showed. If a keg changed
            # meanwhile, others get filled: the response carries the real codes, and labels print from it.
            chosen += available[: item["quantity"]]
            liters += capacity.liters * item["quantity"]
        if _in_liters(lot) and liters > lot.produced_quantity:
            raise ValueError(
                f"The kegs hold {liters.normalize():f} liters but the lot produced "
                f"{lot.produced_quantity.normalize():f} liters."
            )

        # The movements keep the state and location each keg was listed with; saving checks them under lock.
        movements = [keg.move(user_id, command["state_id"], command["location_id"]) for keg in chosen]
        fills = [KegFill(keg.id, lot.lot_id, lot.production_order_id, command["transfer_date"]) for keg in chosen]
        return await self._kegs.save_fills(chosen, fills, movements)
