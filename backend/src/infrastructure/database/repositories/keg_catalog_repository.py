# ══════════════════════════════════════════════════════════════════════════════
# KEG CATALOG REPOSITORY
# Generic over the catalog: entity and model share field names, so mapping is
# done by the entity's dataclass fields.
# ══════════════════════════════════════════════════════════════════════════════

from dataclasses import asdict, fields
from typing import List, Optional

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.domain.entities.keg_catalog import KegCatalogEntry
from src.domain.repositories.keg_catalog_repository import IKegCatalogRepository

_IMMUTABLE_FIELDS = {"id", "created_at"}


class KegCatalogRepository(IKegCatalogRepository):

    def __init__(self, session: AsyncSession, model_cls, entity_cls: type[KegCatalogEntry]) -> None:
        self._session = session
        self._model_cls = model_cls
        self._entity_cls = entity_cls
        self._field_names = [f.name for f in fields(entity_cls)]

    def _to_entity(self, model) -> KegCatalogEntry:
        return self._entity_cls(**{name: getattr(model, name) for name in self._field_names})

    async def _get_model(self, entry_id: int):
        return await self._session.get(self._model_cls, entry_id)

    async def get_by_id(self, entry_id: int) -> Optional[KegCatalogEntry]:
        model = await self._get_model(entry_id)
        return self._to_entity(model) if model else None

    async def find_by_name(self, name: str) -> Optional[KegCatalogEntry]:
        stmt = select(self._model_cls).where(self._model_cls.name == name)
        model = (await self._session.execute(stmt)).scalar_one_or_none()
        return self._to_entity(model) if model else None

    async def get_all(self) -> List[KegCatalogEntry]:
        stmt = (
            select(self._model_cls)
            .where(self._model_cls.is_active.is_(True))
            .order_by(self._model_cls.id)
        )
        rows = (await self._session.execute(stmt)).scalars().all()
        return [self._to_entity(row) for row in rows]

    async def add(self, entry: KegCatalogEntry) -> KegCatalogEntry:
        model = self._model_cls(**asdict(entry))
        self._session.add(model)
        await self._session.flush()
        return self._to_entity(model)

    async def save(self, entry: KegCatalogEntry) -> Optional[KegCatalogEntry]:
        model = await self._get_model(entry.id)
        if model is None:
            return None
        for name in self._field_names:
            if name not in _IMMUTABLE_FIELDS:
                setattr(model, name, getattr(entry, name))
        await self._session.flush()
        return self._to_entity(model)
