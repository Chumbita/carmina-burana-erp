from datetime import datetime
from decimal import Decimal

import pytest

from src.application.dtos.recipe.recipe_commands_dtos import (
    CreateRecipeCommand,
    CreateRecipeIngredientData,
)
from src.application.use_cases.production_order.plan_production_order import PlanProductionOrderUseCase
from src.application.use_cases.recipe.create_recipe_use_case import CreateRecipeUseCase
from src.domain.entities.item import Item
from src.domain.entities.uom import Uom
from src.domain.value_objects.uom_type import UomType


NOW = datetime(2026, 12, 1, 12, 0, 0)


class FakeOrders:
    def __init__(self):
        self.rows = []
        self.next_id = 1

    async def add(self, order):
        order.id = self.next_id
        self.next_id += 1
        self.rows.append(order)
        return order

    async def delete(self, order_id):
        self.rows = [row for row in self.rows if row.id != order_id]


class FakeRecipes:
    def __init__(self):
        self.rows = []
        self.next_id = 1
        self.last_recipe_read_for_update = False

    async def add(self, recipe):
        recipe.id = self.next_id
        self.next_id += 1
        self.rows.append(recipe)

    async def save(self, recipe):
        pass

    async def get_by_id(self, recipe_id, *, for_update=False):
        self.last_recipe_read_for_update = for_update
        return next((row for row in self.rows if row.id == recipe_id), None)

    async def get_active_by_beer_id(self, beer_id, *, for_update=False):
        return next(
            (row for row in self.rows if row.beer_id == beer_id and row.is_active),
            None,
        )

    async def get_latest_by_beer_id(self, beer_id, *, for_update=False):
        rows = [row for row in self.rows if row.beer_id == beer_id]
        return max(rows, key=lambda row: row.version) if rows else None

    async def list_by_beer_id(self, beer_id):
        return [row for row in self.rows if row.beer_id == beer_id]

    async def list_active(self):
        return [row for row in self.rows if row.is_active]

class FakeBeerRepository:
    async def exists(self, beer_id):
        return beer_id == 10


class FakeItems:
    def __init__(self):
        self.rows = {
            10: make_item(10, "IPA", 2),
            20: make_item(20, "Malt", 3),
        }

    async def get_by_id(self, item_id):
        return self.rows.get(item_id)


class FakeUoms:
    def __init__(self):
        self.rows = {
            2: make_uom(2, "Liter", "L", UomType.VOLUME, 1000),
            3: make_uom(3, "Kilogram", "kg", UomType.MASS, 1000000),
            5: make_uom(5, "Gram", "g", UomType.MASS, 1000),
        }

    async def get_by_id(self, uom_id):
        return self.rows.get(uom_id)

    async def get_symbol_by_id(self, uom_id):
        uom = self.rows.get(uom_id)
        return uom.symbol if uom else None


class FakeBomRepository:
    async def get_by_id(self, bom_id):
        return None

    async def get_detailed_bom_by_id(self, bom_id):
        return None


class FakeBalanceRepository:
    async def get_total_available_by_item(self, item_id):
        return Decimal("100000")


class FakeLotRepository:
    async def get_available_by_item_fefo(self, item_id):
        return []


def make_item(item_id, name, base_uom_id):
    return Item(
        id=item_id,
        name=name,
        item_type_id=1,
        brand_id=1,
        base_uom_id=base_uom_id,
        min_stock_level=Decimal("0"),
        is_stockable=True,
        is_batch_tracked=False,
        is_manufacturable=True,
        is_purchasable=True,
        is_sellable=True,
        created_at=NOW,
    )


def make_uom(uom_id, name, symbol, uom_type, factor):
    return Uom(
        id=uom_id,
        name=name,
        symbol=symbol,
        uom_type=uom_type,
        factor_to_base=factor,
        is_base=(factor == 1),
    )


def recipe_command(quantity=Decimal("2500"), ingredient_uom_id=5):
    return CreateRecipeCommand(
        beer_id=10,
        reference_quantity=Decimal("100"),
        expected_quantity=Decimal("90"),
        volume_uom_id=2,
        ingredients=[
            CreateRecipeIngredientData(
                ingredient_item_id=20,
                quantity=quantity,
                uom_id=ingredient_uom_id,
            )
        ],
    )


def make_world():
    orders = FakeOrders()
    recipes = FakeRecipes()
    items = FakeItems()
    uoms = FakeUoms()
    creator = CreateRecipeUseCase(recipes, FakeBeerRepository(), items, uoms)
    planner = PlanProductionOrderUseCase(
        production_order_repository=orders,
        bom_repository=FakeBomRepository(),
        balance_repository=FakeBalanceRepository(),
        lot_repository=FakeLotRepository(),
        recipe_repository=recipes,
        item_repository=items,
        uom_repository=uoms,
    )
    return orders, recipes, items, uoms, creator, planner


@pytest.mark.asyncio
async def test_planned_order_pins_exact_recipe_version_after_successor_is_created():
    orders, recipes, _, _, creator, planner = make_world()
    first_recipe = await creator.execute(recipe_command())

    order = await planner.execute(
        item_id=10,
        bom_id=None,
        recipe_version_id=first_recipe.id,
        planned_quantity=Decimal("100"),
        schedule_date=NOW.date(),
    )
    assert recipes.last_recipe_read_for_update is True
    second_recipe = await creator.execute(recipe_command(quantity=Decimal("4000")))

    assert order.bom_id is None
    assert order.recipe_version_id == first_recipe.id
    assert first_recipe.version == 1
    assert second_recipe.version == 2
    assert recipes.rows[0].is_active is False
    assert orders.rows[0].recipe_version_id == first_recipe.id
    pinned_formula = await planner._formula_resolver.resolve_for_order(order)
    assert pinned_formula["version"] == first_recipe.version
    assert pinned_formula["lines"][0]["quantity"] == Decimal("2.5")


@pytest.mark.asyncio
async def test_recipe_formula_normalizes_ingredient_quantity_to_inventory_base_uom():
    _, recipes, items, uoms, creator, planner = make_world()
    recipe = await creator.execute(recipe_command())

    formula = await planner._formula_resolver.resolve_for_planning(
        item_id=10,
        bom_id=None,
        recipe_version_id=recipe.id,
    )

    assert formula["quantity"] == Decimal("100")
    assert formula["lines"][0]["quantity"] == Decimal("2.5")
    assert formula["lines"][0]["uom_symbol"] == "kg"
