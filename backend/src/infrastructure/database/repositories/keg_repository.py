# ══════════════════════════════════════════════════════════════════════════════
# KEG REPOSITORY AND FILLABLE LOT READER
# The reader only queries production tables; it never writes to them.
# ══════════════════════════════════════════════════════════════════════════════

from dataclasses import asdict, fields
from typing import List, Optional

from sqlalchemy import Integer, exists, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from src.domain.entities.keg import FillableLot, Keg
from src.domain.exceptions.keg_exceptions import KegCodeTakenError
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

    async def list(
        self,
        capacity_id: Optional[int] = None,
        state_id: Optional[int] = None,
        available: bool = False,
    ) -> List[Keg]:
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
        rows = (await self._session.execute(stmt.order_by(KegModel.id))).scalars().all()
        return [_to_keg(row) for row in rows]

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

    async def get(self, lot_id: int) -> Optional[FillableLot]:
        stmt = (
            self._query()
            .where(ProductionOutputModel.lot_id == lot_id)
            .order_by(ProductionOutputModel.id)
            .limit(1)
            .with_for_update(of=InventoryLotModel)
        )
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
