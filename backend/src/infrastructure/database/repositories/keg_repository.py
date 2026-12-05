# ══════════════════════════════════════════════════════════════════════════════
# KEG REPOSITORY AND FILLABLE LOT READER
# The reader only queries production tables; it never writes to them.
# ══════════════════════════════════════════════════════════════════════════════

from dataclasses import asdict, fields
from typing import List, Optional, Tuple

from sqlalchemy import Integer, exists, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from src.domain.entities.keg import FillableLot, Keg, KegFill
from src.domain.exceptions.keg_exceptions import KegCodeTakenError, KegsTakenError
from src.domain.repositories.keg_repository import IFillableLotReader, IKegRepository
from src.domain.value_objects.production_order_status import ProductionOrderStatus
from src.infrastructure.database.models.inventory_lot_model import InventoryLotModel
from src.infrastructure.database.models.item_model import ItemModel
from src.infrastructure.database.models.keg_model import KegFillModel, KegModel, KegStateModel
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

    async def get_by_ids(self, keg_ids: List[int]) -> List[Keg]:
        stmt = (
            select(KegModel)
            .where(KegModel.id.in_(keg_ids), KegModel.is_active.is_(True))
            .order_by(KegModel.id)
        )
        return [_to_keg(row) for row in (await self._session.execute(stmt)).scalars().all()]

    async def save_states(self, kegs: List[Keg]) -> List[Keg]:
        by_id = {keg.id: keg for keg in kegs}
        stmt = select(KegModel).where(KegModel.id.in_(by_id), KegModel.is_active.is_(True)).order_by(KegModel.id)
        models = (await self._session.execute(stmt)).scalars().all()
        for model in models:
            model.state_id = by_id[model.id].state_id
            model.updated_at = by_id[model.id].updated_at
        await self._session.flush()
        return [_to_keg(model) for model in models]

    async def lot_has_fills(self, lot_id: int) -> bool:
        return (await self._session.execute(select(exists().where(KegFillModel.lot_id == lot_id)))).scalar_one()

    async def save_fills(self, kegs: List[Keg], fills: List[KegFill]) -> List[Keg]:
        by_id = {keg.id: keg for keg in kegs}
        stmt = select(KegModel).where(KegModel.id.in_(by_id), KegModel.is_active.is_(True)).order_by(KegModel.id)
        models = (await self._session.execute(stmt)).scalars().all()
        if len(models) != len(by_id):
            raise KegsTakenError()  # deactivated after it was listed as available
        for model in models:
            keg = by_id[model.id]
            model.state_id, model.location_id, model.updated_at = keg.state_id, keg.location_id, keg.updated_at
        self._session.add_all([KegFillModel(**asdict(fill)) for fill in fills])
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
