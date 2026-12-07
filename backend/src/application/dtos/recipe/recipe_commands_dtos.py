from dataclasses import dataclass, field
from decimal import Decimal


@dataclass
class CreateRecipeIngredientData:
    ingredient_item_id: int
    quantity: Decimal
    uom_id: int

    def __post_init__(self) -> None:
        if self.ingredient_item_id is None:
            raise ValueError("ingredient_item_id is required")
        if self.quantity is None or self.quantity <= Decimal("0"):
            raise ValueError("quantity must be greater than zero")
        if self.uom_id is None:
            raise ValueError("uom_id is required")


@dataclass
class CreateRecipeMeasurementData:
    name: str
    value: Decimal
    unit: str


@dataclass
class CreateRecipeCommand:
    beer_id: int
    reference_quantity: Decimal
    expected_quantity: Decimal
    volume_uom_id: int
    ingredients: list[CreateRecipeIngredientData]
    measurements: list[CreateRecipeMeasurementData] = field(default_factory=list)

    def __post_init__(self) -> None:
        if self.beer_id is None:
            raise ValueError("beer_id is required")
        if self.reference_quantity is None or self.reference_quantity <= Decimal("0"):
            raise ValueError("reference_quantity must be greater than zero")
        if self.expected_quantity is None or self.expected_quantity <= Decimal("0"):
            raise ValueError("expected_quantity must be greater than zero")
        if self.volume_uom_id is None:
            raise ValueError("volume_uom_id is required")
        if not self.ingredients:
            raise ValueError("Recipe must have at least one ingredient")
