from datetime import datetime
from decimal import Decimal

from src.domain.entities.item import Item
from src.domain.entities.uom import Uom
from src.domain.value_objects.uom_type import UomType


NOW = datetime(2026, 1, 10, 12, 0, 0)


class FakeRecipeRepository:
    def __init__(self):
        self.rows = []
        self.saved = []
        self.next_id = 1

    async def add(self, recipe):
        recipe.id = self.next_id
        self.next_id += 1
        for index, line in enumerate(recipe.ingredients, start=1):
            line.id = index
            line.recipe_id = recipe.id
        for index, measurement in enumerate(recipe.measurements, start=1):
            measurement.id = index
            measurement.recipe_id = recipe.id
        self.rows.append(recipe)

    async def save(self, recipe):
        self.saved.append(recipe)

    async def get_by_id(self, recipe_id):
        return next(
            (row for row in self.rows if row.id == recipe_id and row.deleted_at is None),
            None,
        )

    async def get_detail_by_id(self, recipe_id):
        return next((row for row in self.rows if row.id == recipe_id), None)

    async def get_active_by_beer_id(self, beer_id, *, for_update=False):
        return next(
            (
                row
                for row in self.rows
                if row.beer_id == beer_id and row.is_active and row.deleted_at is None
            ),
            None,
        )

    async def get_latest_by_beer_id(self, beer_id, *, for_update=False):
        rows = [row for row in self.rows if row.beer_id == beer_id]
        return max(rows, key=lambda row: row.version) if rows else None

    async def list_by_beer_id(self, beer_id):
        return sorted(
            [row for row in self.rows if row.beer_id == beer_id and row.deleted_at is None],
            key=lambda row: row.version,
            reverse=True,
        )

    async def list_active(self):
        return [row for row in self.rows if row.is_active and row.deleted_at is None]


class FakeBeerRepository:
    def __init__(self, beer_ids=(10,)):
        self.beer_ids = set(beer_ids)

    async def exists(self, beer_id):
        return beer_id in self.beer_ids


class FakeItemRepository:
    def __init__(self):
        self.rows = {
            10: make_item(10, "IPA", base_uom_id=2),
            20: make_item(20, "Malt", base_uom_id=3),
            30: make_item(30, "Hops", base_uom_id=3),
        }

    async def get_by_id(self, item_id):
        return self.rows.get(item_id)


class FakeUomRepository:
    def __init__(self):
        self.rows = {
            2: Uom(
                id=2,
                name="Liter",
                symbol="L",
                uom_type=UomType.VOLUME,
                factor_to_base=1000.0,
                is_base=False,
            ),
            3: Uom(
                id=3,
                name="Kilogram",
                symbol="kg",
                uom_type=UomType.MASS,
                factor_to_base=1000000.0,
                is_base=False,
            ),
            4: Uom(
                id=4,
                name="Milliliter",
                symbol="ml",
                uom_type=UomType.VOLUME,
                factor_to_base=1.0,
                is_base=True,
            ),
        }

    async def get_by_id(self, uom_id):
        return self.rows.get(uom_id)

    async def get_symbol_by_id(self, uom_id):
        uom = await self.get_by_id(uom_id)
        return uom.symbol if uom else None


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
