# ══════════════════════════════════════════════════════════════════════════════
# KEG USE CASE FACTORIES
# Each client-defined catalog pairs a domain entity with its table; the router
# only sees the catalog path and the use cases built here.
# ══════════════════════════════════════════════════════════════════════════════

from dataclasses import dataclass

from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession

from src.application.use_cases.keg.fill_kegs import (
    FillKegsUseCase,
    ListFillableLotsUseCase,
    RecommendKegFillUseCase,
)
from src.application.use_cases.keg.manage_keg_catalog import (
    CreateKegCatalogEntryUseCase,
    DeactivateKegCatalogEntryUseCase,
    ListKegCatalogUseCase,
    UpdateKegCatalogEntryUseCase,
)
from src.application.use_cases.keg.manage_kegs import (
    ChangeKegsStateUseCase,
    GetKegDetailUseCase,
    ListKegLabelsUseCase,
    ListKegsUseCase,
    MoveKegUseCase,
    RegisterKegsUseCase,
)
from src.domain.entities.keg_catalog import KegCapacity, KegCatalogEntry, KegLocation, KegState
from src.infrastructure.database.deps import get_db
from src.infrastructure.database.models.keg_model import (
    KegCapacityModel,
    KegLocationModel,
    KegStateModel,
)
from src.infrastructure.database.repositories.keg_catalog_repository import KegCatalogRepository
from src.infrastructure.database.repositories.keg_repository import FillableLotReader, KegRepository


@dataclass(frozen=True)
class KegCatalogUseCases:
    list: ListKegCatalogUseCase
    create: CreateKegCatalogEntryUseCase
    update: UpdateKegCatalogEntryUseCase
    deactivate: DeactivateKegCatalogEntryUseCase


_CATALOGS: dict[str, tuple[type[KegCatalogEntry], type]] = {
    "states": (KegState, KegStateModel),
    "locations": (KegLocation, KegLocationModel),
    "capacities": (KegCapacity, KegCapacityModel),
}


def keg_catalog_use_cases(catalog: str):
    """Builds a FastAPI dependency that yields the use cases of one catalog."""
    entity_cls, _ = _CATALOGS[catalog]

    def dependency(session: AsyncSession = Depends(get_db)) -> KegCatalogUseCases:
        repo = _catalog_repository(session, catalog)
        return KegCatalogUseCases(
            list=ListKegCatalogUseCase(repo, entity_cls),
            create=CreateKegCatalogEntryUseCase(repo, entity_cls),
            update=UpdateKegCatalogEntryUseCase(repo, entity_cls),
            deactivate=DeactivateKegCatalogEntryUseCase(repo, entity_cls),
        )

    return dependency


def _catalog_repository(session: AsyncSession, catalog: str) -> KegCatalogRepository:
    entity_cls, model_cls = _CATALOGS[catalog]
    return KegCatalogRepository(session, model_cls, entity_cls)


def get_register_kegs_use_case(session: AsyncSession = Depends(get_db)) -> RegisterKegsUseCase:
    return RegisterKegsUseCase(
        kegs=KegRepository(session),
        states=_catalog_repository(session, "states"),
        locations=_catalog_repository(session, "locations"),
        capacities=_catalog_repository(session, "capacities"),
    )


def get_list_kegs_use_case(session: AsyncSession = Depends(get_db)) -> ListKegsUseCase:
    return ListKegsUseCase(KegRepository(session))


def get_change_kegs_state_use_case(session: AsyncSession = Depends(get_db)) -> ChangeKegsStateUseCase:
    return ChangeKegsStateUseCase(KegRepository(session), _catalog_repository(session, "states"))


def get_keg_detail_use_case(session: AsyncSession = Depends(get_db)) -> GetKegDetailUseCase:
    return GetKegDetailUseCase(KegRepository(session))


def get_list_keg_labels_use_case(session: AsyncSession = Depends(get_db)) -> ListKegLabelsUseCase:
    return ListKegLabelsUseCase(KegRepository(session))


def get_move_keg_use_case(session: AsyncSession = Depends(get_db)) -> MoveKegUseCase:
    return MoveKegUseCase(
        KegRepository(session), _catalog_repository(session, "states"), _catalog_repository(session, "locations")
    )


def get_list_fillable_lots_use_case(session: AsyncSession = Depends(get_db)) -> ListFillableLotsUseCase:
    return ListFillableLotsUseCase(FillableLotReader(session))


def get_recommend_keg_fill_use_case(session: AsyncSession = Depends(get_db)) -> RecommendKegFillUseCase:
    return RecommendKegFillUseCase(
        KegRepository(session), FillableLotReader(session), _catalog_repository(session, "capacities")
    )


def get_fill_kegs_use_case(session: AsyncSession = Depends(get_db)) -> FillKegsUseCase:
    return FillKegsUseCase(
        kegs=KegRepository(session),
        lots=FillableLotReader(session),
        states=_catalog_repository(session, "states"),
        locations=_catalog_repository(session, "locations"),
        capacities=_catalog_repository(session, "capacities"),
    )
