from datetime import date, datetime
from decimal import Decimal
from typing import List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

from src.application.use_cases.keg.manage_kegs import MAX_KEGS_PER_REQUEST


# ── Requests ──────────────────────────────────────────────────────────

class _NamedCatalogRequest(BaseModel):
    name: str = Field(min_length=1, max_length=60)


class KegStateRequest(_NamedCatalogRequest):
    is_fillable: bool = False
    closes_fill: bool = False


class KegLocationRequest(_NamedCatalogRequest):
    kind: Literal["own", "client", "event"] = "own"


class KegCapacityRequest(BaseModel):
    liters: Decimal = Field(gt=0, le=1000, max_digits=6, decimal_places=2)


# ── Responses ─────────────────────────────────────────────────────────

class KegCatalogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    is_active: bool
    created_at: datetime
    updated_at: Optional[datetime] = None
    deleted_at: Optional[datetime] = None


class KegStateResponse(KegCatalogResponse):
    is_fillable: bool
    closes_fill: bool


class KegLocationResponse(KegCatalogResponse):
    kind: str


class KegCapacityResponse(KegCatalogResponse):
    liters: Decimal


# ── Fleet ─────────────────────────────────────────────────────────────


class RegisterKegsRequest(BaseModel):
    quantity: int = Field(ge=1, le=MAX_KEGS_PER_REQUEST)
    capacity_id: int
    state_id: int
    location_id: int


class ChangeKegsStateRequest(BaseModel):
    keg_ids: List[int] = Field(min_length=1, max_length=MAX_KEGS_PER_REQUEST)
    state_id: int


class KegResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    code: str
    capacity_id: int
    state_id: int
    location_id: int
    is_active: bool
    created_at: datetime
    updated_at: Optional[datetime] = None


# ── Filling ───────────────────────────────────────────────────────────

class FillableLotResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    lot_id: int
    lot_code: str
    production_order_id: int
    item_name: str
    produced_quantity: Decimal
    uom_symbol: str


class FillKegsItem(BaseModel):
    capacity_id: int
    quantity: int = Field(ge=0, le=MAX_KEGS_PER_REQUEST)


class FillKegsRequest(BaseModel):
    lot_id: int
    transfer_date: date
    state_id: int
    location_id: int
    items: List[FillKegsItem] = Field(min_length=1, max_length=20)


class KegFillLineResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    capacity_id: int
    liters: Decimal
    available_codes: List[str]
    recommended: int


class KegFillPlanResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    lot: FillableLotResponse
    lines: List[KegFillLineResponse]


# ── Card and movements ────────────────────────────────────────────────

class MoveKegRequest(BaseModel):
    state_id: int
    location_id: int
    emptied: bool = False


class KegFillRecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    lot_id: int
    lot_code: str
    production_order_id: int
    beer_name: str
    style: Optional[str] = None
    production_date: Optional[datetime] = None
    expiration_date: Optional[datetime] = None
    transfer_date: date
    emptied_at: Optional[datetime] = None
    created_at: datetime


class KegMovementRecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_name: str
    from_state: str
    to_state: str
    from_location: str
    to_location: str
    emptied: bool
    created_at: datetime


class KegDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    code: str
    is_active: bool
    capacity_id: int
    capacity_name: str
    state_id: int
    state_name: str
    location_id: int
    location_name: str
    current: Optional[KegFillRecordResponse] = None
    fills: List[KegFillRecordResponse]
    movements: List[KegMovementRecordResponse]


# ── Labels ────────────────────────────────────────────────────────────

class KegLabelResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    code: str
    capacity_name: str
    lot_id: int
    lot_code: str
    beer_name: str
    style: Optional[str] = None
    production_date: Optional[datetime] = None
    expiration_date: Optional[datetime] = None
    transfer_date: date
