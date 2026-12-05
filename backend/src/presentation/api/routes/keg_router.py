from typing import List

from fastapi import APIRouter, Depends, status
from pydantic import BaseModel

from src.presentation.dependencies.auth import get_current_user
from src.application.use_cases.keg.fill_kegs import FillKegsUseCase, ListFillableLotsUseCase
from src.presentation.dependencies.use_cases.keg import (
    KegCatalogUseCases,
    get_fill_kegs_use_case,
    get_list_fillable_lots_use_case,
    keg_catalog_use_cases,
)
from src.presentation.schemas.keg_schemas import (
    KegCapacityRequest,
    KegCapacityResponse,
    KegCatalogResponse,
    FillableLotResponse,
    FillKegsRequest,
    KegResponse,
    KegLocationRequest,
    KegLocationResponse,
    KegStateRequest,
)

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
        return await uc.update.execute(entry_id, body.model_dump())

    @keg_router.delete(
        f"{base}/{{entry_id}}",
        status_code=status.HTTP_204_NO_CONTENT,
        name=f"deactivate_keg_{catalog}",
    )
    async def deactivate_entry(entry_id: int, uc: KegCatalogUseCases = Depends(use_cases)) -> None:
        await uc.deactivate.execute(entry_id)


_register_catalog("states", KegStateRequest, KegCatalogResponse)
_register_catalog("locations", KegLocationRequest, KegLocationResponse)
_register_catalog("capacities", KegCapacityRequest, KegCapacityResponse)


@keg_router.get("/fillable-lots", response_model=List[FillableLotResponse])
async def list_fillable_lots(uc: ListFillableLotsUseCase = Depends(get_list_fillable_lots_use_case)):
    return await uc.execute()


@keg_router.post("/fill", response_model=List[KegResponse], status_code=status.HTTP_201_CREATED)
async def fill_kegs(body: FillKegsRequest, uc: FillKegsUseCase = Depends(get_fill_kegs_use_case)):
    return await uc.execute(body.model_dump())
