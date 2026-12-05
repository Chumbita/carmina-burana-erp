from datetime import datetime
from decimal import Decimal
from typing import Literal, Optional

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
