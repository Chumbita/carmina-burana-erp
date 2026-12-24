# ══════════════════════════════════════════════════════════════════════════════
# KEG REPOSITORY AND FILLABLE LOT READER
# The reader only queries production tables; it never writes to them.
# ══════════════════════════════════════════════════════════════════════════════

from dataclasses import asdict, fields
from typing import List, Optional, Set, Tuple

from sqlalchemy import Integer, exists, func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import aliased

from src.domain.entities.keg import (
    FillableLot,
    Keg,
    KegDetail,
    KegFill,
    KegFillRecord,
    KegLabel,
    KegMovement,
    KegMovementRecord,
)
from src.domain.exceptions.keg_exceptions import KegCodeTakenError, KegsTakenError
from src.domain.repositories.keg_repository import IFillableLotReader, IKegRepository
from src.domain.value_objects.production_order_status import ProductionOrderStatus
from src.infrastructure.database.models.beer_model import BeerModel
from src.infrastructure.database.models.inventory_lot_model import InventoryLotModel
from src.infrastructure.database.models.item_model import ItemModel
from src.infrastructure.database.models.keg_model import (
    KegCapacityModel,
    KegFillModel,
    KegLocationModel,
    KegModel,
    KegMovementModel,
    KegStateModel,
)
from src.infrastructure.database.models.user_model import UserModel
from src.infrastructure.database.models.production_order_model import (
    ProductionOrderModel,
    ProductionOutputModel,
)
from src.infrastructure.database.models.uom_model import UomModel
from src.infrastructure.database.pagination import paginate

_KEG_FIELDS = [f.name for f in fields(Keg)]


def _to_keg(model: KegModel) -> Keg:
    return Keg(**{name: getattr(model, name) for name in _KEG_FIELDS})


class KegRepository(IKegRepository):

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def last_code_number(self) -> int:
        number = func.max(func.cast(func.substring(KegModel.code, 3), Integer))
        return (await self._session.execute(select(func.coalesce(number, 0)))).scalar_one()

    async def add_many(self, kegs: List[Keg]) -> List[Keg]:
        models = [KegModel(**asdict(keg)) for keg in kegs]
        self._session.add_all(models)
        try:
            await self._session.flush()
        except IntegrityError as exc:
            if "keg_code_key" in str(exc.orig):
                raise KegCodeTakenError() from exc
            raise
        return [_to_keg(model) for model in models]

    @staticmethod
    def _list_stmt(capacity_id: Optional[int], state_id: Optional[int], available: bool):
        stmt = select(KegModel).where(KegModel.is_active.is_(True))
        if capacity_id is not None:
            stmt = stmt.where(KegModel.capacity_id == capacity_id)
        if state_id is not None:
            stmt = stmt.where(KegModel.state_id == state_id)
        if available:
            open_fill = exists().where(KegFillModel.keg_id == KegModel.id, KegFillModel.emptied_at.is_(None))
            stmt = (
                stmt.join(KegStateModel, KegStateModel.id == KegModel.state_id)
                .where(KegStateModel.is_fillable.is_(True), ~open_fill)
            )
        return stmt.order_by(KegModel.id)

    async def list(
        self,
        capacity_id: Optional[int] = None,
        state_id: Optional[int] = None,
        available: bool = False,
    ) -> List[Keg]:
        rows = (await self._session.execute(self._list_stmt(capacity_id, state_id, available))).scalars().all()
        return [_to_keg(row) for row in rows]

    async def list_page(
        self,
        offset: int,
        limit: int,
        capacity_id: Optional[int] = None,
        state_id: Optional[int] = None,
        available: bool = False,
    ) -> Tuple[List[Keg], int]:
        rows, total = await paginate(
            self._session, self._list_stmt(capacity_id, state_id, available), offset=offset, limit=limit
        )
        return [_to_keg(row) for (row,) in rows], total

    async def _active_models(self, condition, lock: bool = False) -> List[KegModel]:
        stmt = select(KegModel).where(condition, KegModel.is_active.is_(True)).order_by(KegModel.id)
        if lock:
            # Locks in id order, so two writers never wait on each other in a cycle. populate_existing
            # refreshes rows this session already loaded (e.g. by `list`), so checks see the locked values.
            stmt = stmt.with_for_update().execution_options(populate_existing=True)
        return list((await self._session.execute(stmt)).scalars().all())

    async def get_by_ids(self, keg_ids: List[int], lock: bool = False) -> List[Keg]:
        return [_to_keg(model) for model in await self._active_models(KegModel.id.in_(keg_ids), lock)]

    async def get_by_code(self, code: str, lock: bool = False) -> Optional[Keg]:
        models = await self._active_models(KegModel.code == code, lock)
        return _to_keg(models[0]) if models else None

    async def open_fill_keg_ids(self, keg_ids: List[int]) -> Set[int]:
        stmt = select(KegFillModel.keg_id).where(KegFillModel.keg_id.in_(keg_ids), KegFillModel.emptied_at.is_(None))
        return set((await self._session.execute(stmt)).scalars().all())

    async def save_movements(self, kegs: List[Keg], movements: List[KegMovement]) -> List[Keg]:
        by_id = {keg.id: keg for keg in kegs}
        for model in await self._active_models(KegModel.id.in_(by_id)):
            keg = by_id[model.id]
            model.state_id, model.location_id, model.updated_at = keg.state_id, keg.location_id, keg.updated_at
        for movement in movements:
            if movement.emptied:
                await self._session.execute(
                    update(KegFillModel)
                    .where(KegFillModel.keg_id == movement.keg_id, KegFillModel.emptied_at.is_(None))
                    .values(emptied_at=movement.created_at)
                )
        self._session.add_all([KegMovementModel(**asdict(movement)) for movement in movements])
        await self._session.flush()
        return kegs

    async def get_detail(self, code: str) -> Optional[KegDetail]:
        stmt = (
            select(KegModel, KegCapacityModel.name, KegStateModel.name, KegLocationModel.name)
            .join(KegCapacityModel, KegCapacityModel.id == KegModel.capacity_id)
            .join(KegStateModel, KegStateModel.id == KegModel.state_id)
            .join(KegLocationModel, KegLocationModel.id == KegModel.location_id)
            .where(KegModel.code == code)
        )
        row = (await self._session.execute(stmt)).first()
        if row is None:
            return None
        keg, capacity_name, state_name, location_name = row
        return KegDetail(
            id=keg.id,
            code=keg.code,
            is_active=keg.is_active,
            capacity_id=keg.capacity_id,
            capacity_name=capacity_name,
            state_id=keg.state_id,
            state_name=state_name,
            location_id=keg.location_id,
            location_name=location_name,
            fills=await self._fill_records(keg.id),
            movements=await self._movement_records(keg.id),
        )

    async def _fill_records(self, keg_id: int) -> List[KegFillRecord]:
        stmt = (
            select(
                KegFillModel.id,
                KegFillModel.lot_id,
                InventoryLotModel.lot_code,
                KegFillModel.production_order_id,
                ItemModel.name,
                BeerModel.style,
                InventoryLotModel.production_date,
                InventoryLotModel.expiration_date,
                KegFillModel.transfer_date,
                KegFillModel.emptied_at,
                KegFillModel.created_at,
            )
            .join(InventoryLotModel, InventoryLotModel.id == KegFillModel.lot_id)
            .join(ItemModel, ItemModel.id == InventoryLotModel.item_id)
            .outerjoin(BeerModel, BeerModel.item_id == ItemModel.id)
            .where(KegFillModel.keg_id == keg_id)
            .order_by(KegFillModel.id.desc())
        )
        return [KegFillRecord(*row) for row in (await self._session.execute(stmt)).all()]

    async def _movement_records(self, keg_id: int) -> List[KegMovementRecord]:
        from_state, to_state = aliased(KegStateModel), aliased(KegStateModel)
        from_location, to_location = aliased(KegLocationModel), aliased(KegLocationModel)
        stmt = (
            select(
                KegMovementModel.id,
                UserModel.full_name,
                from_state.name,
                to_state.name,
                from_location.name,
                to_location.name,
                KegMovementModel.emptied,
                KegMovementModel.created_at,
            )
            .join(UserModel, UserModel.id == KegMovementModel.user_id)
            .join(from_state, from_state.id == KegMovementModel.from_state_id)
            .join(to_state, to_state.id == KegMovementModel.to_state_id)
            .join(from_location, from_location.id == KegMovementModel.from_location_id)
            .join(to_location, to_location.id == KegMovementModel.to_location_id)
            .where(KegMovementModel.keg_id == keg_id)
            .order_by(KegMovementModel.id.desc())
        )
        return [KegMovementRecord(*row) for row in (await self._session.execute(stmt)).all()]

    async def list_labels(self) -> List[KegLabel]:
        stmt = (
            select(
                KegModel.code,
                KegCapacityModel.name,
                KegFillModel.lot_id,
                InventoryLotModel.lot_code,
                ItemModel.name,
                BeerModel.style,
                InventoryLotModel.production_date,
                InventoryLotModel.expiration_date,
                KegFillModel.transfer_date,
            )
            .join(KegModel, KegModel.id == KegFillModel.keg_id)
            .join(KegCapacityModel, KegCapacityModel.id == KegModel.capacity_id)
            .join(InventoryLotModel, InventoryLotModel.id == KegFillModel.lot_id)
            .join(ItemModel, ItemModel.id == InventoryLotModel.item_id)
            .outerjoin(BeerModel, BeerModel.item_id == ItemModel.id)
            .where(KegFillModel.emptied_at.is_(None), KegModel.is_active.is_(True))
            .order_by(KegFillModel.lot_id.desc(), KegModel.id)
        )
        return [KegLabel(*row) for row in (await self._session.execute(stmt)).all()]

    async def lot_has_fills(self, lot_id: int) -> bool:
        return (await self._session.execute(select(exists().where(KegFillModel.lot_id == lot_id)))).scalar_one()

    async def save_fills(self, kegs: List[Keg], fills: List[KegFill], movements: List[KegMovement]) -> List[Keg]:
        by_id = {keg.id: keg for keg in kegs}
        listed = {m.keg_id: (m.from_state_id, m.from_location_id) for m in movements}
        models = await self._active_models(KegModel.id.in_(by_id), lock=True)
        if len(models) != len(by_id):
            raise KegsTakenError()  # deactivated after it was listed as available
        if any((model.state_id, model.location_id) != listed[model.id] for model in models):
            raise KegsTakenError()  # moved after it was listed as available
        for model in models:
            keg = by_id[model.id]
            model.state_id, model.location_id, model.updated_at = keg.state_id, keg.location_id, keg.updated_at
        self._session.add_all([KegFillModel(**asdict(fill)) for fill in fills])
        self._session.add_all([KegMovementModel(**asdict(movement)) for movement in movements])
        try:
            await self._session.flush()
        except IntegrityError as exc:
            # Two fills read the same keg as available; the open-fill index lets only one through.
            if "uq_keg_fill_open_keg" in str(exc.orig):
                raise KegsTakenError() from exc
            raise
        return [_to_keg(model) for model in models]


class FillableLotReader(IFillableLotReader):

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    def _query(self):
        return (
            select(
                ProductionOutputModel.lot_id,
                InventoryLotModel.lot_code,
                ProductionOrderModel.id,
                ItemModel.name,
                ProductionOutputModel.quantity,
                UomModel.symbol,
            )
            .join(ProductionOrderModel, ProductionOrderModel.id == ProductionOutputModel.production_order_id)
            .join(InventoryLotModel, InventoryLotModel.id == ProductionOutputModel.lot_id)
            .join(ItemModel, ItemModel.id == ProductionOutputModel.item_id)
            .join(UomModel, UomModel.id == ItemModel.base_uom_id)
            .where(ProductionOrderModel.status == ProductionOrderStatus.DONE.value)
        )

    @staticmethod
    def _to_entity(row) -> FillableLot:
        return FillableLot(*row)

    async def get(self, lot_id: int, lock: bool = False) -> Optional[FillableLot]:
        stmt = self._query().where(ProductionOutputModel.lot_id == lot_id).order_by(ProductionOutputModel.id).limit(1)
        if lock:
            stmt = stmt.with_for_update(of=InventoryLotModel)
        row = (await self._session.execute(stmt)).first()
        return self._to_entity(row) if row else None

    async def list_unfilled(self) -> List[FillableLot]:
        # shortcut: a lot with several production outputs is listed once per output; group by lot if production starts doing that.
        stmt = (
            self._query()
            .where(~exists().where(KegFillModel.lot_id == ProductionOutputModel.lot_id))
            .order_by(ProductionOrderModel.completed_at.desc().nullslast(), ProductionOutputModel.id.desc())
        )
        return [self._to_entity(row) for row in (await self._session.execute(stmt)).all()]
