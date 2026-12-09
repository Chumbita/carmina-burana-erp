from datetime import datetime
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class RecipeIngredientRequestSchema(BaseModel):
    ingredient_item_id: int
    quantity: Decimal = Field(..., gt=0)
    uom_id: int


class RecipeMeasurementRequestSchema(BaseModel):
    name: str = Field(..., min_length=1, max_length=80)
    value: Decimal
    unit: str = Field(..., min_length=1, max_length=30)


class CreateRecipeRequestSchema(BaseModel):
    beer_id: int
    reference_quantity: Decimal = Field(..., gt=0)
    expected_quantity: Decimal = Field(..., gt=0)
    volume_uom_id: int
    ingredients: list[RecipeIngredientRequestSchema] = Field(..., min_length=1)
    measurements: list[RecipeMeasurementRequestSchema] = Field(default_factory=list)


class RecipeIngredientResponseSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: Optional[int]
    ingredient_item_id: int
    ingredient_item_name: str
    quantity: Decimal
    uom_id: int
    uom_symbol: str


class RecipeMeasurementResponseSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: Optional[int]
    name: str
    value: Decimal
    unit: str


class ScaleRecipeRequestSchema(BaseModel):
    target_quantity: Decimal = Field(..., gt=0)
    target_uom_id: int


class ScaledRecipeIngredientResponseSchema(BaseModel):
    ingredient_item_id: int
    ingredient_item_name: str
    quantity: Decimal
    uom_id: int
    uom_symbol: str


class ScaledRecipeResponseSchema(BaseModel):
    recipe_id: int
    version: int
    target_quantity: Decimal
    target_uom_id: int
    target_uom_symbol: str
    expected_output_quantity: Decimal
    ingredients: list[ScaledRecipeIngredientResponseSchema]


class RecipeResponseSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    beer_id: int
    beer_name: str
    version: int
    is_active: bool
    reference_quantity: Decimal
    expected_quantity: Decimal
    volume_uom_id: int
    volume_uom_symbol: str
    valid_from: datetime
    valid_to: Optional[datetime]
    created_at: datetime
    ingredients: list[RecipeIngredientResponseSchema]
    measurements: list[RecipeMeasurementResponseSchema]


class RecipeBeerOptionSchema(BaseModel):
    id: int
    name: str


class RecipeUomOptionSchema(BaseModel):
    id: int
    name: str
    symbol: str


class RecipeIngredientOptionSchema(BaseModel):
    item_id: int
    name: str
    category: str
    uom_id: int
    uom_symbol: str


class RecipeFormOptionsSchema(BaseModel):
    beers: list[RecipeBeerOptionSchema]
    volume_uoms: list[RecipeUomOptionSchema]
    ingredients: list[RecipeIngredientOptionSchema]


class RecipePaginationSchema(BaseModel):
    page: int
    page_size: int
    total_items: int
    total_pages: int


class RecipeSummaryResponseSchema(BaseModel):
    id: int
    beer_name: str
    version: int
    is_active: bool
    reference_quantity: Decimal
    expected_quantity: Decimal
    volume_uom_symbol: str
    valid_from: datetime


class RecipePaginatedResponseSchema(BaseModel):
    data: list[RecipeSummaryResponseSchema]
    pagination: RecipePaginationSchema
