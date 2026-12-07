from datetime import datetime
from decimal import Decimal

from sqlalchemy import CheckConstraint, ForeignKeyConstraint, UniqueConstraint

from src.domain.entities.recipe import Recipe, RecipeIngredient, RecipeMeasurement
from src.infrastructure.database.models.recipe_model import RecipeModel
from src.infrastructure.database.models.production_order_model import ProductionOrderModel
from src.infrastructure.database.repositories.recipe_repository import RecipeRepository


NOW = datetime(2026, 1, 10, 12, 0, 0)


def test_recipe_model_enforces_unique_beer_version_and_single_active_version():
    constraints = [
        constraint
        for constraint in RecipeModel.__table__.constraints
        if isinstance(constraint, UniqueConstraint)
    ]

    assert any(
        [column.name for column in constraint.columns] == ["beer_id", "version"]
        for constraint in constraints
    )
    active_index = RecipeModel.__table__.indexes
    assert any(
        index.unique
        and [column.name for column in index.columns] == ["beer_id"]
        and index.dialect_options["postgresql"]["where"] is not None
        for index in active_index
    )


def test_recipe_repository_maps_complete_snapshot_without_bom_entities():
    recipe = Recipe(
        id=7,
        beer_id=10,
        version=3,
        reference_quantity=Decimal("100"),
        expected_quantity=Decimal("90"),
        volume_uom_id=2,
        valid_from=NOW,
        created_at=NOW,
        ingredients=[
            RecipeIngredient(
                id=8,
                recipe_id=7,
                ingredient_item_id=20,
                quantity=Decimal("25.5"),
                uom_id=3,
                created_at=NOW,
            )
        ],
        measurements=[
            RecipeMeasurement(
                id=9,
                recipe_id=7,
                name="ABV",
                value=Decimal("5.2"),
                unit="%",
            )
        ],
    )

    model = RecipeRepository._to_model(recipe)
    restored = RecipeRepository._to_entity(model)

    assert restored.id == 7
    assert restored.beer_id == 10
    assert restored.version == 3
    assert restored.expected_quantity == Decimal("90")
    assert restored.ingredients[0].ingredient_item_id == 20
    assert restored.ingredients[0].quantity == Decimal("25.5")
    assert restored.measurements[0].name == "ABV"
    assert restored.measurements[0].value == Decimal("5.2")


def test_production_order_allows_one_recipe_or_bom_source_and_restricts_recipe_delete():
    model = ProductionOrderModel.__table__
    assert model.c.bom_id.nullable is True
    assert model.c.recipe_version_id.nullable is True
    assert any(
        index.name == "ix_production_order_recipe_version_id"
        and [column.name for column in index.columns] == ["recipe_version_id"]
        for index in model.indexes
    )

    recipe_foreign_keys = [
        constraint
        for constraint in model.foreign_key_constraints
        if any(element.parent.name == "recipe_version_id" for element in constraint.elements)
    ]
    assert len(recipe_foreign_keys) == 1
    assert recipe_foreign_keys[0].ondelete == "RESTRICT"

    checks = [
        constraint.sqltext
        for constraint in model.constraints
        if isinstance(constraint, CheckConstraint)
        and constraint.name == "ck_production_order_one_recipe_source"
    ]
    assert len(checks) == 1
    assert "bom_id IS NOT NULL" in str(checks[0])
    assert "recipe_version_id IS NOT NULL" in str(checks[0])


def test_production_order_mapper_preserves_recipe_version_id():
    from src.domain.value_objects.production_order_status import ProductionOrderStatus
    from src.infrastructure.database.repositories.production_order_repository import (
        ProductionOrderRepository,
    )

    model = ProductionOrderModel(
        id=12,
        item_id=10,
        bom_id=None,
        recipe_version_id=7,
        planned_quantity=Decimal("100"),
        produced_quantity=Decimal("0"),
        status=ProductionOrderStatus.PLANNED.value,
        created_at=NOW,
    )
    model.consumptions = []
    model.outputs = []

    order = ProductionOrderRepository._to_entity(model)

    assert order.bom_id is None
    assert order.recipe_version_id == 7
    assert order.planned_quantity == Decimal("100")


def test_recipe_repository_can_lock_snapshot_for_planning_and_delete():
    from sqlalchemy.dialects import postgresql

    from src.infrastructure.database.repositories.recipe_repository import RecipeRepository

    class Result:
        @staticmethod
        def scalar_one_or_none():
            return None

    class Session:
        statement = None

        async def execute(self, statement):
            self.statement = statement
            return Result()

    session = Session()
    import asyncio

    asyncio.run(RecipeRepository(session).get_by_id(7, for_update=True))
    sql = str(session.statement.compile(dialect=postgresql.dialect()))

    assert "FOR UPDATE" in sql
