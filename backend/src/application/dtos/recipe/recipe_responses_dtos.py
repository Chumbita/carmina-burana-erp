from dataclasses import dataclass, field
from datetime import datetime
from decimal import Decimal
from typing import Optional


@dataclass
class RecipeIngredientResponse:
    id: Optional[int]
    ingredient_item_id: int
    ingredient_item_name: str
    quantity: Decimal
    uom_id: int
    uom_symbol: str


@dataclass
class RecipeMeasurementResponse:
    id: Optional[int]
    name: str
    value: Decimal
    unit: str


@dataclass
class RecipeBeerOptionResponse:
    id: int
    name: str


@dataclass
class RecipeUomOptionResponse:
    id: int
    name: str
    symbol: str


@dataclass
class RecipeIngredientOptionResponse:
    item_id: int
    name: str
    category: str
    uom_id: int
    uom_symbol: str


@dataclass
class RecipeFormOptionsResponse:
    beers: list[RecipeBeerOptionResponse] = field(default_factory=list)
    volume_uoms: list[RecipeUomOptionResponse] = field(default_factory=list)
    ingredients: list[RecipeIngredientOptionResponse] = field(default_factory=list)


@dataclass
class RecipeResponse:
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
    ingredients: list[RecipeIngredientResponse] = field(default_factory=list)
    measurements: list[RecipeMeasurementResponse] = field(default_factory=list)


@dataclass
class ScaledRecipeIngredientResponse:
    ingredient_item_id: int
    ingredient_item_name: str
    quantity: Decimal
    uom_id: int
    uom_symbol: str


@dataclass
class ScaledRecipeResponse:
    recipe_id: int
    version: int
    target_quantity: Decimal
    target_uom_id: int
    target_uom_symbol: str
    expected_output_quantity: Decimal
    ingredients: list[ScaledRecipeIngredientResponse] = field(default_factory=list)
