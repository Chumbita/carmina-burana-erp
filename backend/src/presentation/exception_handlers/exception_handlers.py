from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError

from src.domain.exceptions.item_exceptions import (
    ItemNotFoundException,
    ItemAlreadyDeletedException,
    SpecializedItemUpdateException,
)
from src.domain.exceptions.supply_exceptions import SupplyNotFoundException

from src.domain.exceptions.bom_exceptions import BomNotFoundException, BomCreationException
from src.domain.exceptions.recipe_exceptions import (
    BeerNotFoundException,
    RecipeNotFoundException,
    RecipeUomMismatchException,
    RecipeVersionConflictException,
    RecipeVersionNotActiveException,
    RecipeVersionReferencedException,
)

from src.domain.exceptions.inventory_exceptions import DuplicateLotCodeError

from src.domain.exceptions.supply_entry_exceptions import (
    SupplyEntryNotFound,
    SupplyEntryAlreadyCancelled,
    SupplyEntryItemsConsumed,
    InvalidSupplyEntryData,
)

from src.domain.exceptions.supplier_exceptions import (
    DuplicateSupplierNameError,
    SupplierNotFoundError,
)
from src.domain.exceptions.brand_exceptions import (
    BrandNotFoundError,
    DuplicateBrandNameError,
)

from src.domain.exceptions.production_exceptions import (
    ProductionOrderNotFoundException,
    ProductionOrderCannotBeCancelledException,
    ProductionOrderCannotBeDiscardedException,
    ProductionOrderCannotBeUpdatedException,
    BomNotFoundException,
    InsufficientStockForProductionException,
)

from src.domain.exceptions.keg_exceptions import (
    DuplicateKegCatalogEntryError,
    KegCatalogEntryNotFoundError,
    KegCodeTakenError,
    KegNotFoundError,
    KegsTakenError,
    NotEnoughKegsError,
    LotAlreadyFilledError,
    LotNotFillableError,
)


def register_exception_handlers(app: FastAPI) -> None:

    """ 
    Registro centralizado de exception handlers para la aplicación.
    Cada vez que se agregue un nuevo módulo con sus propias excepciones de dominio,
    registrar los handlers correspondientes en este archivo agrupados por módulo.
    """
        
    # ======================
    # GENERIC EXCEPTIONS
    # ======================

    @app.exception_handler(ValueError)
    async def value_error_handler(request: Request, exc: ValueError):
        return JSONResponse(status_code=422, content={"detail": str(exc)})

    @app.exception_handler(IntegrityError)
    async def integrity_error_handler(request: Request, exc: IntegrityError):
        return JSONResponse(status_code=400, content={"detail": "One or more referenced values do not exist."})

    # ======================
    # ITEM EXCEPTIONS
    # ======================
    @app.exception_handler(ItemNotFoundException)
    async def item_not_found_handler(request: Request, exc: ItemNotFoundException):
        return JSONResponse(status_code=404, content={"detail": str(exc)})

    @app.exception_handler(ItemAlreadyDeletedException)
    async def item_deleted_handler(request: Request, exc: ItemAlreadyDeletedException):
        return JSONResponse(status_code=400, content={"detail": str(exc)})

    @app.exception_handler(SpecializedItemUpdateException)
    async def specialized_update_handler(request: Request, exc: SpecializedItemUpdateException):
        return JSONResponse(status_code=422, content={"detail": str(exc)})

    # ======================
    # SUPPLY EXCEPTIONS
    # ======================
    @app.exception_handler(SupplyNotFoundException)
    async def supply_not_found_handler(request: Request, exc: SupplyNotFoundException):
        return JSONResponse(status_code=404, content={"detail": str(exc)})

    # ======================
    # SUPPLY ENTRY EXCEPTIONS
    # ======================
    @app.exception_handler(SupplyEntryNotFound)
    async def supply_entry_not_found_handler(request: Request, exc: SupplyEntryNotFound):
        return JSONResponse(status_code=404, content={"detail": str(exc)})

    @app.exception_handler(SupplyEntryAlreadyCancelled)
    async def supply_entry_already_cancelled_handler(request: Request, exc: SupplyEntryAlreadyCancelled):
        return JSONResponse(status_code=409, content={"detail": str(exc)})

    @app.exception_handler(SupplyEntryItemsConsumed)
    async def supply_entry_items_consumed_handler(request: Request, exc: SupplyEntryItemsConsumed):
        return JSONResponse(status_code=409, content={"detail": str(exc)})

    @app.exception_handler(InvalidSupplyEntryData)
    async def invalid_supply_entry_data_handler(request: Request, exc: InvalidSupplyEntryData):
        return JSONResponse(status_code=422, content={"detail": str(exc)})

    # ======================
    # SUPPLIER EXCEPTIONS
    # ======================
    @app.exception_handler(DuplicateSupplierNameError)
    async def duplicate_supplier_name_handler(request: Request, exc: DuplicateSupplierNameError):
        return JSONResponse(status_code=409, content={"detail": str(exc)})

    @app.exception_handler(SupplierNotFoundError)
    async def supplier_not_found_handler(request: Request, exc: SupplierNotFoundError):
        return JSONResponse(status_code=404, content={"detail": str(exc)})

    # ======================
    # BRAND EXCEPTIONS
    # ======================
    @app.exception_handler(DuplicateBrandNameError)
    async def duplicate_brand_name_handler(request: Request, exc: DuplicateBrandNameError):
        return JSONResponse(status_code=409, content={"detail": str(exc)})

    @app.exception_handler(BrandNotFoundError)
    async def brand_not_found_handler(request: Request, exc: BrandNotFoundError):
        return JSONResponse(status_code=404, content={"detail": str(exc)})

    # ======================
    # INVENTORY EXCEPTIONS
    # ======================
    @app.exception_handler(DuplicateLotCodeError)
    async def duplicate_lot_code_handler(request: Request, exc: DuplicateLotCodeError):
        return JSONResponse(status_code=409, content={"detail": str(exc)})

    # ======================
    # BOM EXCEPTIONS
    # ======================

    @app.exception_handler(BomNotFoundException)
    async def bom_not_found_handler(request: Request, exc: BomNotFoundException):
        return JSONResponse(status_code=404, content={"detail": str(exc)})

    @app.exception_handler(BomCreationException)
    async def bom_creation_handler(request: Request, exc: BomCreationException):
        return JSONResponse(status_code=422, content={"detail": str(exc)})

    # ======================
    # RECIPE EXCEPTIONS
    # ======================
    @app.exception_handler(RecipeNotFoundException)
    @app.exception_handler(BeerNotFoundException)
    async def recipe_not_found_handler(request: Request, exc: Exception):
        return JSONResponse(status_code=404, content={"detail": str(exc)})

    @app.exception_handler(RecipeUomMismatchException)
    async def recipe_uom_mismatch_handler(request: Request, exc: RecipeUomMismatchException):
        return JSONResponse(status_code=422, content={"detail": str(exc)})

    @app.exception_handler(RecipeVersionConflictException)
    @app.exception_handler(RecipeVersionNotActiveException)
    @app.exception_handler(RecipeVersionReferencedException)
    async def recipe_version_conflict_handler(request: Request, exc: Exception):
        return JSONResponse(status_code=409, content={"detail": str(exc)})

    # ======================
    # PRODUCTION EXCEPTIONS
    # ======================
    
    @app.exception_handler(ProductionOrderNotFoundException)
    async def production_order_not_found_handler(request: Request, exc: ProductionOrderNotFoundException):
        return JSONResponse(status_code=404, content={"detail": str(exc)})

    @app.exception_handler(ProductionOrderCannotBeCancelledException)
    async def production_order_cannot_be_cancelled_handler(request: Request, exc: ProductionOrderCannotBeCancelledException):
        return JSONResponse(status_code=409, content={"detail": str(exc)})

    @app.exception_handler(ProductionOrderCannotBeDiscardedException)
    async def production_order_cannot_be_discarded_handler(request: Request, exc: ProductionOrderCannotBeDiscardedException):
        return JSONResponse(status_code=409, content={"detail": str(exc)})

    @app.exception_handler(ProductionOrderCannotBeUpdatedException)
    async def production_order_cannot_be_updated_handler(request: Request, exc: ProductionOrderCannotBeUpdatedException):
        return JSONResponse(status_code=409, content={"detail": str(exc)})

    @app.exception_handler(InsufficientStockForProductionException)
    async def insufficient_stock_production_handler(request: Request, exc: InsufficientStockForProductionException):
        return JSONResponse(
            status_code=422,
            content={
                "detail": {
                    "message": "Stock insuficiente para la orden de producción",
                    "missing": exc.missing, 
                }
            }
        )

    # ======================
    # KEG EXCEPTIONS
    # ======================
    @app.exception_handler(DuplicateKegCatalogEntryError)
    async def duplicate_keg_catalog_entry_handler(request: Request, exc: DuplicateKegCatalogEntryError):
        return JSONResponse(status_code=409, content={"detail": str(exc)})

    @app.exception_handler(KegCatalogEntryNotFoundError)
    async def keg_catalog_entry_not_found_handler(request: Request, exc: KegCatalogEntryNotFoundError):
        return JSONResponse(status_code=404, content={"detail": str(exc)})

    @app.exception_handler(LotNotFillableError)
    async def lot_not_fillable_handler(request: Request, exc: LotNotFillableError):
        return JSONResponse(status_code=422, content={"detail": str(exc)})

    @app.exception_handler(LotAlreadyFilledError)
    async def lot_already_filled_handler(request: Request, exc: LotAlreadyFilledError):
        return JSONResponse(status_code=409, content={"detail": str(exc)})

    @app.exception_handler(KegNotFoundError)
    async def keg_not_found_handler(request: Request, exc: KegNotFoundError):
        return JSONResponse(status_code=404, content={"detail": str(exc)})

    @app.exception_handler(KegCodeTakenError)
    async def keg_code_taken_handler(request: Request, exc: KegCodeTakenError):
        return JSONResponse(status_code=409, content={"detail": str(exc)})

    @app.exception_handler(NotEnoughKegsError)
    async def not_enough_kegs_handler(request: Request, exc: NotEnoughKegsError):
        return JSONResponse(status_code=409, content={"detail": str(exc)})

    @app.exception_handler(KegsTakenError)
    async def kegs_taken_handler(request: Request, exc: KegsTakenError):
        return JSONResponse(status_code=409, content={"detail": str(exc)})
