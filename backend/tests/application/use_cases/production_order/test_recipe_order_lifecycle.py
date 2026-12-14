from datetime import date, datetime
from decimal import Decimal

import pytest

from src.application.use_cases.production_order.cancel_production_order import CancelProductionOrderUseCase
from src.application.use_cases.production_order.update_production_order import UpdateProductionOrderUseCase
from src.domain.entities.item import Item
from src.domain.entities.production_order import ProductionOrder
from src.domain.entities.recipe import Recipe, RecipeIngredient
from src.domain.entities.uom import Uom
from src.domain.value_objects.production_order_status import ProductionOrderStatus
from src.domain.value_objects.uom_type import UomType


NOW = datetime(2026, 12, 1, 12, 0, 0)


class FakeOrders:
    def __init__(self, order):
        self.order = order

    async def get_by_id(self, order_id, *, for_update=False):
        return self.order if order_id == self.order.id else None

    async def save(self, order):
        return order


class FakeBoms:
    async def get_by_id(self, bom_id):
        return None

    async def get_detailed_bom_by_id(self, bom_id):
        return None


class FakeRecipes:
    def __init__(self, recipe):
        self.recipe = recipe

    async def get_by_id(self, recipe_id, *, for_update=False):
        return self.recipe if recipe_id == self.recipe.id else None


class FakeItems:
    def __init__(self):
        self.rows = {
            10: make_item(10, "IPA", 2),
            20: make_item(20, "Malt", 3),
        }

    async def get_by_id(self, item_id):
        return self.rows.get(item_id)


class FakeUoms:
    rows = {
        2: Uom(2, "Liter", "L", UomType.VOLUME, False, 1000.0),
        3: Uom(3, "Kilogram", "kg", UomType.MASS, False, 1000000.0),
    }

    async def get_by_id(self, uom_id):
        return self.rows.get(uom_id)


class FakeLot:
    id = 100


class FakeLots:
    async def get_available_by_item_fefo(self, item_id):
        return [FakeLot()]


class FakeBalance:
    def __init__(self):
        self.reserved_quantity = Decimal("10")
        self.available_quantity = Decimal("1000")
        self.is_depleted = False
        self.released = Decimal("0")

    def release_reservation(self, quantity):
        self.reserved_quantity -= quantity
        self.available_quantity += quantity
        self.released += quantity

    def reserve(self, quantity):
        self.available_quantity -= quantity
        self.reserved_quantity += quantity


class FakeBalances:
    def __init__(self):
        self.balance = FakeBalance()

    async def get_by_lot(self, item_id, lot_id):
        return self.balance

    async def save(self, balance):
        pass

    async def get_total_available_by_item(self, item_id):
        return Decimal("100000")


class FakeTransactions:
    def __init__(self):
        self.rows = []

    async def add(self, transaction):
        self.rows.append(transaction)


class NoOpAudit:
    pass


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


def make_order_and_repos():
    recipe = Recipe(
        id=7,
        beer_id=10,
        version=3,
        is_active=False,
        reference_quantity=Decimal("100"),
        expected_quantity=Decimal("90"),
        volume_uom_id=2,
        valid_from=datetime(2026, 11, 1),
        valid_to=datetime(2026, 11, 30),
        created_at=NOW,
        ingredients=[
            RecipeIngredient(
                id=1,
                recipe_id=7,
                ingredient_item_id=20,
                quantity=Decimal("2.5"),
                uom_id=3,
                created_at=NOW,
            )
        ],
    )
    order = ProductionOrder(
        id=21,
        item_id=10,
        bom_id=None,
        recipe_version_id=7,
        planned_quantity=Decimal("100"),
        created_at=NOW,
        schedule_date=date(2026, 12, 1),
        status=ProductionOrderStatus.PLANNED,
    )
    return order, recipe


@pytest.mark.asyncio
async def test_cancel_releases_stock_from_order_pinned_recipe_version():
    order, recipe = make_order_and_repos()
    orders = FakeOrders(order)
    balances = FakeBalances()
    transactions = FakeTransactions()
    use_case = CancelProductionOrderUseCase(
        production_order_repository=orders,
        bom_repository=FakeBoms(),
        balance_repository=balances,
        lot_repository=FakeLots(),
        transaction_repository=transactions,
        recipe_repository=FakeRecipes(recipe),
        item_repository=FakeItems(),
        uom_repository=FakeUoms(),
    )

    cancelled = await use_case.execute(order.id)

    assert cancelled.status == ProductionOrderStatus.CANCELLED
    assert cancelled.recipe_version_id == recipe.id
    assert balances.balance.released == Decimal("2.5")
    assert len(transactions.rows) == 1
    assert transactions.rows[0].item_id == 20


@pytest.mark.asyncio
async def test_update_quantity_uses_pinned_recipe_formula():
    order, recipe = make_order_and_repos()
    orders = FakeOrders(order)
    use_case = UpdateProductionOrderUseCase(
        production_order_repository=orders,
        bom_repository=FakeBoms(),
        balance_repository=FakeBalances(),
        lot_repository=FakeLots(),
        transaction_repository=FakeTransactions(),
        recipe_repository=FakeRecipes(recipe),
        item_repository=FakeItems(),
        uom_repository=FakeUoms(),
    )

    updated = await use_case.execute(
        order_id=order.id,
        planned_quantity=Decimal("200"),
        schedule_date=date(2026, 12, 2),
    )

    assert updated.planned_quantity == Decimal("200")
    assert updated.recipe_version_id == recipe.id
    assert updated.bom_id is None
