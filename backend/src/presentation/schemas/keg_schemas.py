from datetime import date, datetime
from decimal import Decimal
from typing import List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


# ── Requests ──────────────────────────────────────────────────────────

class KegStateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=60)


class KegLocationRequest(KegStateRequest):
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


class KegLocationResponse(KegCatalogResponse):
    kind: str


class KegCapacityResponse(KegCatalogResponse):
    liters: Decimal


# ── Filling ───────────────────────────────────────────────────────────

class FillKegsItem(BaseModel):
    capacity_id: int
    quantity: int = Field(ge=0, le=500)


class FillKegsRequest(BaseModel):
    lot_id: int
    transfer_date: date
    state_id: int
    location_id: int
    items: List[FillKegsItem] = Field(min_length=1, max_length=20)


class KegResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    code: str
    lot_id: int
    production_order_id: int
    capacity_id: int
    state_id: int
    location_id: int
    transfer_date: date
    created_at: datetime


class FillableLotResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    lot_id: int
    lot_code: str
    production_order_id: int
    item_name: str
    produced_quantity: Decimal
    uom_symbol: str
