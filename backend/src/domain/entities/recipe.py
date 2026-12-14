from dataclasses import dataclass, field
from datetime import datetime
from decimal import Decimal
from typing import Optional


@dataclass
class RecipeIngredient:
    ingredient_item_id: int
    quantity: Decimal
    uom_id: int
    created_at: datetime
    id: Optional[int] = None
    recipe_id: Optional[int] = None

    def __post_init__(self) -> None:
        if self.ingredient_item_id is None:
            raise ValueError("ingredient_item_id is required")
        if self.quantity is None or not self.quantity.is_finite() or self.quantity <= Decimal("0"):
            raise ValueError("quantity must be greater than zero")
        if self.uom_id is None:
            raise ValueError("uom_id is required")


@dataclass
class RecipeMeasurement:
    name: str
    value: Decimal
    unit: str
    id: Optional[int] = None
    recipe_id: Optional[int] = None

    def __post_init__(self) -> None:
        self.name = self.name.strip() if self.name else ""
        self.unit = self.unit.strip() if self.unit else ""
        if not self.name:
            raise ValueError("measurement name is required")
        if self.value is None or not self.value.is_finite():
            raise ValueError("measurement value must be finite")
        if not self.unit:
            raise ValueError("measurement unit is required")


@dataclass
class Recipe:
    beer_id: int
    version: int
    reference_quantity: Decimal
    expected_quantity: Decimal
    volume_uom_id: int
    valid_from: datetime
    created_at: datetime
    ingredients: list[RecipeIngredient] = field(default_factory=list)
    measurements: list[RecipeMeasurement] = field(default_factory=list)
    id: Optional[int] = None
    is_active: bool = True
    valid_to: Optional[datetime] = None
    deleted_at: Optional[datetime] = None

    def __post_init__(self) -> None:
        self._validate()

    def _validate(self) -> None:
        if self.beer_id is None:
            raise ValueError("beer_id is required")
        if self.version is None or isinstance(self.version, bool) or self.version < 1:
            raise ValueError("version must be a positive integer (>= 1)")
        if self.reference_quantity is None or self.reference_quantity <= Decimal("0"):
            raise ValueError("reference_quantity must be greater than zero")
        if self.expected_quantity is None or self.expected_quantity <= Decimal("0"):
            raise ValueError("expected_quantity must be greater than zero")
        if self.volume_uom_id is None:
            raise ValueError("volume_uom_id is required")
        if self.valid_from is None:
            raise ValueError("valid_from is required")
        if self.valid_to is not None and self.valid_to < self.valid_from:
            raise ValueError("valid_to cannot be earlier than valid_from")
        if not self.ingredients:
            raise ValueError("Recipe must have at least one ingredient")

        ingredient_ids = [line.ingredient_item_id for line in self.ingredients]
        if len(ingredient_ids) != len(set(ingredient_ids)):
            raise ValueError("Duplicate ingredient_item_id in recipe")

    def close(self, closed_at: datetime) -> None:
        if not self.is_active:
            raise ValueError("Only an active recipe version can be closed")
        if closed_at < self.valid_from:
            raise ValueError("valid_to cannot be earlier than valid_from")
        self.is_active = False
        self.valid_to = closed_at
