# ════════════════════════════════════════════════════════════════════════
# KEG CATALOG REPOSITORY INTERFACE (states, locations, capacities)
# ════════════════════════════════════════════════════════════════════════

from typing import List, Optional, Protocol

from src.domain.entities.keg_catalog import KegCatalogEntry


class IKegCatalogRepository(Protocol):

    async def get_by_id(self, entry_id: int) -> Optional[KegCatalogEntry]:
        ...

    async def find_by_name(self, name: str) -> Optional[KegCatalogEntry]:
        """Looks up active and inactive entries, so a deleted name can be reactivated."""
        ...

    async def get_all(self) -> List[KegCatalogEntry]:
        """Active entries ordered by id: the first one is the default in selects."""
        ...

    async def add(self, entry: KegCatalogEntry) -> KegCatalogEntry:
        ...

    async def save(self, entry: KegCatalogEntry) -> Optional[KegCatalogEntry]:
        ...
