# ══════════════════════════════════════════════════════════════════════════════
# KEG CATALOG USE CASES
# One implementation serves the three catalogs; the entity class decides the
# fields and validation of each one.
# ══════════════════════════════════════════════════════════════════════════════

from dataclasses import replace
from typing import List

from src.domain.entities.keg_catalog import KegCatalogEntry
from src.domain.exceptions.keg_exceptions import (
    DuplicateKegCatalogEntryError,
    KegCatalogEntryNotFoundError,
)
from src.domain.repositories.keg_catalog_repository import IKegCatalogRepository


class _KegCatalogUseCase:
    def __init__(
        self,
        repo: IKegCatalogRepository,
        entity_cls: type[KegCatalogEntry] = KegCatalogEntry,
    ) -> None:
        self._repo = repo
        self._entity_cls = entity_cls

    async def _get_or_raise(self, entry_id: int) -> KegCatalogEntry:
        entry = await self._repo.get_by_id(entry_id)
        if entry is None:
            raise KegCatalogEntryNotFoundError(self._entity_cls.label, entry_id)
        return entry

    async def _save_or_raise(self, entry: KegCatalogEntry) -> KegCatalogEntry:
        # The row can disappear between reading and saving it.
        saved = await self._repo.save(entry)
        if saved is None:
            raise KegCatalogEntryNotFoundError(self._entity_cls.label, entry.id)
        return saved


class ListKegCatalogUseCase(_KegCatalogUseCase):
    async def execute(self) -> List[KegCatalogEntry]:
        return await self._repo.get_all()


class CreateKegCatalogEntryUseCase(_KegCatalogUseCase):
    async def execute(self, fields: dict) -> KegCatalogEntry:
        entry = self._entity_cls(**fields)

        existing = await self._repo.find_by_name(entry.name)
        if existing is None:
            return await self._repo.add(entry)
        if existing.is_active:
            raise DuplicateKegCatalogEntryError(entry.label, entry.name)

        # A deleted entry with the same name comes back instead of colliding with it.
        existing.reactivate(**fields)
        return await self._save_or_raise(existing)


class UpdateKegCatalogEntryUseCase(_KegCatalogUseCase):
    async def execute(self, entry_id: int, fields: dict) -> KegCatalogEntry:
        entry = await self._get_or_raise(entry_id)
        candidate = replace(entry, **fields)

        existing = await self._repo.find_by_name(candidate.name)
        if existing is not None and existing.id != entry.id:
            raise DuplicateKegCatalogEntryError(entry.label, candidate.name)

        entry.update(**fields)
        return await self._save_or_raise(entry)


class DeactivateKegCatalogEntryUseCase(_KegCatalogUseCase):
    async def execute(self, entry_id: int) -> None:
        entry = await self._get_or_raise(entry_id)
        entry.deactivate()
        await self._save_or_raise(entry)
