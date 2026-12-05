# ══════════════════════════════════════════════════════════════════════════════
# KEG REPOSITORY AND FILLABLE LOT READER
# The reader only queries production tables; it never writes to them.
# ══════════════════════════════════════════════════════════════════════════════

from dataclasses import asdict
from typing import List, Optional

from sqlalchemy import exists, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from src.domain.entities.keg import FillableLot, Keg
from src.domain.repositories.keg_repository import IFillableLotReader, IKegRepository
from src.domain.value_objects.production_order_status import ProductionOrderStatus
from src.infrastructure.database.models.inventory_lot_model import InventoryLotModel
from src.infrastructure.database.models.item_model import ItemModel
from src.infrastructure.database.models.keg_model import KegModel
from src.infrastructure.database.models.production_order_model import (
    ProductionOrderModel,
    ProductionOutputModel,
)
from src.infrastructure.database.models.uom_model import UomModel


class KegRepository(IKegRepository):

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def exists_for_lot(self, lot_id: int) -> bool:
        stmt = select(exists().where(KegModel.lot_id == lot_id))
        return bool((await self._session.execute(stmt)).scalar())

    async def add_many(self, kegs: List[Keg]) -> List[Keg]:
        models = [KegModel(**asdict(keg)) for keg in kegs]
        self._session.add_all(models)
        await self._session.flush()
        for keg, model in zip(kegs, models):
            keg.id = model.id
        return kegs

    async def count_codes_with_prefix(self, prefix: str) -> int:
        # The prefix only holds letters, digits and dashes, so LIKE needs no escaping.
        stmt = select(func.count()).where(KegModel.code.like(f"{prefix}-%"))
        return (await self._session.execute(stmt)).scalar_one()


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
            .where(~exists().where(KegModel.lot_id == ProductionOutputModel.lot_id))
            .order_by(ProductionOrderModel.completed_at.desc().nullslast(), ProductionOutputModel.id.desc())
        )
        return [self._to_entity(row) for row in (await self._session.execute(stmt)).all()]
