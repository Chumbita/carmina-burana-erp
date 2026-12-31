from typing import List, Optional

from fastapi import APIRouter, Depends, Query, status
from pydantic import BaseModel

from src.domain.entities.user import User
from src.presentation.dependencies.auth import get_current_user
from src.application.use_cases.keg.fill_kegs import (
    FillKegsUseCase,
    ListFillableLotsUseCase,
    RecommendKegFillUseCase,
)
from src.application.use_cases.keg.manage_kegs import (
    ChangeKegsStateUseCase,
    GetKegDetailUseCase,
    ListKegLabelsUseCase,
    ListKegsUseCase,
    MoveKegUseCase,
    RegisterKegsUseCase,
)
from src.presentation.dependencies.use_cases.keg import (
    KegCatalogUseCases,
    get_change_kegs_state_use_case,
    get_fill_kegs_use_case,
    get_keg_detail_use_case,
    get_list_fillable_lots_use_case,
    get_list_keg_labels_use_case,
    get_list_kegs_use_case,
    get_move_keg_use_case,
    get_recommend_keg_fill_use_case,
    get_register_kegs_use_case,
    keg_catalog_use_cases,
)
from src.presentation.schemas.keg_schemas import (
    KegCapacityRequest,
    KegCapacityResponse,
    KegCatalogResponse,
    ChangeKegsStateRequest,
    FillableLotResponse,
    FillKegsRequest,
    KegDetailResponse,
    KegFillPlanResponse,
    KegLabelResponse,
    KegResponse,
    KegStateResponse,
    RegisterKegsRequest,
    KegLocationRequest,
    KegLocationResponse,
    KegStateRequest,
    MoveKegRequest,
)

from src.presentation.schemas.pagination_schema import PaginatedResponse
from src.shared.pagination import parse_pagination

keg_router = APIRouter(prefix="/kegs", tags=["Kegs"], dependencies=[Depends(get_current_user)])


def _register_catalog(
    catalog: str,
    request_schema: type[BaseModel],
    response_schema: type[BaseModel],
) -> None:
    """Same CRUD for each client-defined catalog; only the schemas change."""
    use_cases = keg_catalog_use_cases(catalog)
    base = f"/config/{catalog}"

    @keg_router.get(base, response_model=List[response_schema], name=f"list_keg_{catalog}")
    async def list_entries(uc: KegCatalogUseCases = Depends(use_cases)):
        return await uc.list.execute()

    @keg_router.post(
        base,
        response_model=response_schema,
        status_code=status.HTTP_201_CREATED,
        name=f"create_keg_{catalog}",
    )
    async def create_entry(body: request_schema, uc: KegCatalogUseCases = Depends(use_cases)):
        return await uc.create.execute(body.model_dump())

    @keg_router.put(f"{base}/{{entry_id}}", response_model=response_schema, name=f"update_keg_{catalog}")
    async def update_entry(
        entry_id: int, body: request_schema, uc: KegCatalogUseCases = Depends(use_cases)
    ):
        # Only the fields sent change, so renaming a state keeps its other flags.
        return await uc.update.execute(entry_id, body.model_dump(exclude_unset=True))

    @keg_router.delete(
        f"{base}/{{entry_id}}",
        status_code=status.HTTP_204_NO_CONTENT,
        name=f"deactivate_keg_{catalog}",
    )
    async def deactivate_entry(entry_id: int, uc: KegCatalogUseCases = Depends(use_cases)) -> None:
        await uc.deactivate.execute(entry_id)


_register_catalog("states", KegStateRequest, KegStateResponse)
_register_catalog("locations", KegLocationRequest, KegLocationResponse)
_register_catalog("capacities", KegCapacityRequest, KegCapacityResponse)


@keg_router.get("/fillable-lots", response_model=List[FillableLotResponse])
async def list_fillable_lots(uc: ListFillableLotsUseCase = Depends(get_list_fillable_lots_use_case)):
    return await uc.execute()


@keg_router.get("/fillable-lots/{lot_id}/recommendation", response_model=KegFillPlanResponse)
async def recommend_keg_fill(
    lot_id: int, uc: RecommendKegFillUseCase = Depends(get_recommend_keg_fill_use_case)
):
    return await uc.execute(lot_id)


@keg_router.post("/fill", response_model=List[KegResponse], status_code=status.HTTP_201_CREATED)
async def fill_kegs(
    body: FillKegsRequest,
    uc: FillKegsUseCase = Depends(get_fill_kegs_use_case),
    user: User = Depends(get_current_user),
):
    return await uc.execute(body.model_dump(), user.id)


@keg_router.get("", response_model=PaginatedResponse[KegResponse])
async def list_kegs(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1),
    capacity_id: Optional[int] = None,
    state_id: Optional[int] = None,
    available: bool = Query(False, description="Only kegs in a fillable state and not holding a lot."),
    uc: ListKegsUseCase = Depends(get_list_kegs_use_case),
):
    filters = {"capacity_id": capacity_id, "state_id": state_id, "available": available}
    result = await uc.execute(filters, parse_pagination(page, page_size, max_page_size=50))
    return PaginatedResponse.from_page(result)


@keg_router.post("", response_model=List[KegResponse], status_code=status.HTTP_201_CREATED)
async def register_kegs(body: RegisterKegsRequest, uc: RegisterKegsUseCase = Depends(get_register_kegs_use_case)):
    return await uc.execute(body.model_dump())


@keg_router.patch("/state", response_model=List[KegResponse])
async def change_kegs_state(
    body: ChangeKegsStateRequest,
    uc: ChangeKegsStateUseCase = Depends(get_change_kegs_state_use_case),
    user: User = Depends(get_current_user),
):
    return await uc.execute(body.model_dump(), user.id)


@keg_router.get("/labels", response_model=List[KegLabelResponse])
async def list_keg_labels(uc: ListKegLabelsUseCase = Depends(get_list_keg_labels_use_case)):
    return await uc.execute()


# Declared after every fixed path (/fillable-lots, /state, /fill…), so a keg code never shadows them.
@keg_router.get("/{code}", response_model=KegDetailResponse)
async def get_keg_detail(code: str, uc: GetKegDetailUseCase = Depends(get_keg_detail_use_case)):
    return await uc.execute(code)


@keg_router.post("/{code}/movements", response_model=KegDetailResponse, status_code=status.HTTP_201_CREATED)
async def move_keg(
    code: str,
    body: MoveKegRequest,
    uc: MoveKegUseCase = Depends(get_move_keg_use_case),
    user: User = Depends(get_current_user),
):
    return await uc.execute(code, body.model_dump(), user.id)
