from typing import Optional
from datetime import date, datetime, timedelta
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, update, or_

from src.domain.entities.supply_entry import SupplyEntryOrder, SupplyEntryLine
from src.domain.value_objects.supply_entry_status import SupplyEntryStatus
from src.domain.repositories.supply_entry_repository import (
    ISupplyEntryRepository,
    SupplyEntryDetailData,
    SupplyEntryLineDetailData,
    SupplyEntryListItemData,
)
from src.infrastructure.database.models.supplier_model import SupplierModel
from src.infrastructure.database.models.item_model import ItemModel
from src.infrastructure.database.models.brand_model import BrandModel
from src.infrastructure.database.models.supply_entry_order_model import SupplyEntryOrderModel
from src.infrastructure.database.models.supply_entry_line_model import SupplyEntryLineModel
from src.infrastructure.database.pagination import paginate


class SupplyEntryRepository(ISupplyEntryRepository):

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    # ── Mappers ──────────────────────────────────────────────────

    @staticmethod
    def _order_to_entity(model: SupplyEntryOrderModel) -> SupplyEntryOrder:
        return SupplyEntryOrder(
            id=model.id,
            supplier_id=model.supplier_id,
            document_number=model.document_number,
            entry_date=model.entry_date,
            description=model.description,
            cancellation_reason=model.cancellation_reason,
            status=SupplyEntryStatus(model.status),
            created_at=model.created_at,
            canceled_at=model.canceled_at,
        )

    @staticmethod
    def _order_to_model(entity: SupplyEntryOrder) -> SupplyEntryOrderModel:
        return SupplyEntryOrderModel(
            supplier_id=entity.supplier_id,
            document_number=entity.document_number,
            entry_date=entity.entry_date,
            description=entity.description,
            cancellation_reason=entity.cancellation_reason,
            status=entity.status.value,
            created_at=entity.created_at,
            canceled_at=entity.canceled_at,
        )

    @staticmethod
    def _line_to_entity(model: SupplyEntryLineModel) -> SupplyEntryLine:
        return SupplyEntryLine(
            id=model.id,
            item_id=model.item_id,
            quantity=model.quantity,
            unit_cost=model.unit_cost,
            expiration_date=model.expiration_date,
            lot_code=model.lot_code,
            comment=model.comment,
        )

    @staticmethod
    def _line_to_model(entity: SupplyEntryLine, supply_entry_id: int) -> SupplyEntryLineModel:
        return SupplyEntryLineModel(
            supply_entry_id=supply_entry_id,
            item_id=entity.item_id,
            quantity=entity.quantity,
            unit_cost=entity.unit_cost,
            expiration_date=entity.expiration_date,
            lot_code=entity.lot_code,
            comment=entity.comment,
        )

    # ── Commands ─────────────────────────────────────────────────

    async def add_order(self, order: SupplyEntryOrder) -> SupplyEntryOrder:
        model = self._order_to_model(order)
        self._session.add(model)
        await self._session.flush()
        order.id = model.id
        return order

    async def add_line(self, line: SupplyEntryLine, supply_entry_id: int) -> None:
        model = self._line_to_model(line, supply_entry_id)
        self._session.add(model)
        await self._session.flush()

    async def set_cancelled(
        self, order_id: int, canceled_at: datetime, reason: Optional[str] = None
    ) -> None:
        stmt = (
            update(SupplyEntryOrderModel)
            .where(SupplyEntryOrderModel.id == order_id)
            .values(
                status=SupplyEntryStatus.CANCELED.value,
                canceled_at=canceled_at,
                cancellation_reason=reason,
            )
        )
        await self._session.execute(stmt)
        await self._session.flush()

    async def update_order(self, order: SupplyEntryOrder) -> None:
        stmt = (
            update(SupplyEntryOrderModel)
            .where(SupplyEntryOrderModel.id == order.id)
            .values(
                supplier_id=order.supplier_id,
                document_number=order.document_number,
                entry_date=order.entry_date,
                description=order.description,
            )
        )
        await self._session.execute(stmt)
        await self._session.flush()

    async def update_line(self, line: SupplyEntryLine) -> None:
        stmt = (
            update(SupplyEntryLineModel)
            .where(SupplyEntryLineModel.id == line.id)
            .values(
                item_id=line.item_id,
                quantity=line.quantity,
                unit_cost=line.unit_cost,
                expiration_date=line.expiration_date,
                lot_code=line.lot_code,
                comment=line.comment,
            )
        )
        await self._session.execute(stmt)
        await self._session.flush()

    async def delete_line(self, line_id: int) -> None:
        from sqlalchemy import delete

        stmt = delete(SupplyEntryLineModel).where(SupplyEntryLineModel.id == line_id)
        await self._session.execute(stmt)
        await self._session.flush()

    async def get_line_by_id(self, line_id: int) -> Optional[SupplyEntryLine]:
        result = await self._session.get(SupplyEntryLineModel, line_id)
        if result is None:
            return None
        return self._line_to_entity(result)

    # ── Queries ──────────────────────────────────────────────────

    async def find_by_id(
        self, entry_id: int, for_update: bool = False
    ) -> Optional[SupplyEntryDetailData]:
        stmt_order = select(
            SupplyEntryOrderModel,
            SupplierModel.name.label("supplier_name"),
            SupplierModel.phone.label("supplier_phone"),
        ).outerjoin(
            SupplierModel,
            SupplyEntryOrderModel.supplier_id == SupplierModel.id,
        ).where(SupplyEntryOrderModel.id == entry_id)

        if for_update:
            stmt_order = stmt_order.with_for_update(of=SupplyEntryOrderModel)

        result = await self._session.execute(stmt_order)
        row = result.one_or_none()

        if row is None:
            return None

        order_model, supplier_name, supplier_phone = row

        stmt_lines = select(
            SupplyEntryLineModel,
            ItemModel.name.label("item_name"),
            BrandModel.name.label("brand_name"),
        ).join(
            ItemModel,
            SupplyEntryLineModel.item_id == ItemModel.id,
        ).outerjoin(
            BrandModel,
            ItemModel.brand_id == BrandModel.id,
        ).where(
            SupplyEntryLineModel.supply_entry_id == entry_id,
        ).order_by(SupplyEntryLineModel.id)

        result_lines = await self._session.execute(stmt_lines)
        line_rows = result_lines.all()

        lines = [
            SupplyEntryLineDetailData(
                item_id=line_model.item_id,
                item_name=item_name,
                brand_name=brand_name,
                quantity=line_model.quantity,
                unit_cost=line_model.unit_cost,
                expiration_date=line_model.expiration_date,
                lot_code=line_model.lot_code,
                lot_id=line_model.id,
                line_id=line_model.id,
                comment=line_model.comment,
            )
            for line_model, item_name, brand_name in line_rows
        ]

        return SupplyEntryDetailData(
            id=order_model.id,
            document_number=order_model.document_number,
            supplier_id=order_model.supplier_id,
            supplier_name=supplier_name,
            supplier_phone=supplier_phone,
            entry_date=order_model.entry_date,
            description=order_model.description,
            cancellation_reason=order_model.cancellation_reason,
            status=order_model.status,
            created_at=order_model.created_at,
            canceled_at=order_model.canceled_at,
            lines=lines,
        )

    async def find_all(
        self,
        supplier_id: Optional[int] = None,
        date_from: Optional[date] = None,
        date_to: Optional[date] = None,
        search: Optional[str] = None,
        offset: Optional[int] = None,
        limit: Optional[int] = None,
    ) -> tuple[list[SupplyEntryListItemData], int]:
        line_stats = select(
            SupplyEntryLineModel.supply_entry_id,
            func.count(SupplyEntryLineModel.id).label("items_count"),
            func.sum(
                SupplyEntryLineModel.quantity * SupplyEntryLineModel.unit_cost
            ).label("total_cost"),
        ).group_by(SupplyEntryLineModel.supply_entry_id).subquery()

        stmt = select(
            SupplyEntryOrderModel,
            SupplierModel.name.label("supplier_name"),
            line_stats.c.items_count,
            line_stats.c.total_cost,
        ).outerjoin(
            SupplierModel,
            SupplyEntryOrderModel.supplier_id == SupplierModel.id,
        ).outerjoin(
            line_stats,
            SupplyEntryOrderModel.id == line_stats.c.supply_entry_id,
        ).order_by(SupplyEntryOrderModel.created_at.desc())

        if supplier_id is not None:
            stmt = stmt.where(SupplyEntryOrderModel.supplier_id == supplier_id)

        if date_from is not None:
            stmt = stmt.where(SupplyEntryOrderModel.entry_date >= date_from)

        if date_to is not None:
            stmt = stmt.where(SupplyEntryOrderModel.entry_date < date_to + timedelta(days=1))

        if search:
            search_like = f"%{search}%"
            stmt = stmt.where(
                or_(
                    SupplyEntryOrderModel.document_number.ilike(search_like),
                    SupplierModel.name.ilike(search_like),
                )
            )

        if offset is not None and limit is not None:
            rows, total = await paginate(self._session, stmt, offset=offset, limit=limit)
        else:
            result = await self._session.execute(stmt)
            rows = result.all()
            total = len(rows)

        return [
            SupplyEntryListItemData(
                id=order_model.id,
                document_number=order_model.document_number,
                supplier_id=order_model.supplier_id,
                supplier_name=supplier_name,
                entry_date=order_model.entry_date,
                description=order_model.description,
                cancellation_reason=order_model.cancellation_reason,
                status=order_model.status,
                created_at=order_model.created_at,
                canceled_at=order_model.canceled_at,
                items_count=items_count or 0,
                total_cost=total_cost or Decimal("0"),
            )
            for order_model, supplier_name, items_count, total_cost in rows
        ], total
