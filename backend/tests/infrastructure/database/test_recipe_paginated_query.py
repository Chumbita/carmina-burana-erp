from datetime import datetime
from decimal import Decimal
from types import SimpleNamespace

import pytest
from sqlalchemy.dialects import postgresql

from src.infrastructure.database.repositories.recipe_repository import RecipeRepository


class EmptyResult:
    def all(self):
        return []

    def scalar_one_or_none(self):
        return None


class ProjectionResult:
    def __init__(self, row):
        self.row = row

    def all(self):
        return [SimpleNamespace(_mapping=self.row)]


class CapturingSession:
    def __init__(self):
        self.count_statement = None
        self.data_statement = None

    async def scalar(self, statement):
        self.count_statement = statement
        return 0

    async def execute(self, statement):
        self.data_statement = statement
        return EmptyResult()


@pytest.mark.asyncio
async def test_list_paginated_maps_only_summary_projection_rows():
    summary = {
        "id": 8,
        "beer_name": "IPA",
        "version": 2,
        "is_active": False,
        "reference_quantity": Decimal("100"),
        "expected_quantity": Decimal("90"),
        "volume_uom_symbol": "L",
        "valid_from": datetime(2026, 12, 9),
    }

    class SessionWithRow(CapturingSession):
        async def scalar(self, statement):
            self.count_statement = statement
            return 1

        async def execute(self, statement):
            self.data_statement = statement
            return ProjectionResult(summary)

    session = SessionWithRow()
    recipes, total = await RecipeRepository(session).list_paginated(
        offset=0,
        limit=20,
        q=None,
        status="inactive",
    )

    assert recipes == [summary]
    assert total == 1


@pytest.mark.asyncio
async def test_detail_lookup_includes_soft_deleted_recipe_versions():
    session = CapturingSession()

    detail = await RecipeRepository(session).get_detail_by_id(42)

    where_sql = str(
        session.data_statement.whereclause.compile(dialect=postgresql.dialect())
    ).lower()
    assert detail is None
    assert "recipe.id" in where_sql
    assert "deleted_at" not in where_sql


@pytest.mark.asyncio
async def test_beer_options_are_selected_from_beer_records_and_active_items():
    session = CapturingSession()

    options = await RecipeRepository(session).list_beer_options()

    sql = str(session.data_statement.compile(dialect=postgresql.dialect())).lower()
    assert options == []
    assert "from beer" in sql
    assert "item.status" not in sql
    assert "item.deleted_at is null" in sql


@pytest.mark.asyncio
async def test_new_recipe_beer_options_exclude_beers_with_an_active_recipe():
    session = CapturingSession()

    options = await RecipeRepository(session).list_beer_options(
        available_for_new_recipe=True
    )

    sql = str(session.data_statement.compile(dialect=postgresql.dialect())).lower()
    assert options == []
    assert "from beer" in sql
    assert "not (exists" in sql
    assert "recipe.beer_id = beer.item_id" in sql
    assert "recipe.is_active is true" in sql
    assert "recipe.deleted_at is null" in sql


@pytest.mark.asyncio
async def test_recipe_detail_options_keep_inactive_supply_categories():
    session = CapturingSession()

    options = await RecipeRepository(session).list_ingredient_options(
        include_inactive=True
    )

    sql = str(session.data_statement.compile(dialect=postgresql.dialect())).lower()
    assert options == []
    assert "join supply" in sql
    assert "packaging_supply" not in sql
    assert "item.status" not in sql


@pytest.mark.asyncio
async def test_volume_uom_options_filter_to_volume_type():
    session = CapturingSession()

    options = await RecipeRepository(session).list_volume_uom_options()

    sql = str(session.data_statement.compile(dialect=postgresql.dialect())).lower()
    assert options == []
    assert "from uom" in sql
    assert "uom.uom_type =" in sql
    assert "volume" in str(session.data_statement.compile(compile_kwargs={"literal_binds": True})).lower()


@pytest.mark.asyncio
async def test_ingredient_options_include_only_production_supplies():
    session = CapturingSession()

    options = await RecipeRepository(session).list_ingredient_options()

    sql = str(session.data_statement.compile(dialect=postgresql.dialect())).lower()
    assert options == []
    assert "supply.supply_category" in sql
    assert "join supply" in sql
    assert "packaging_supply" not in sql
    assert "coalesce(" not in sql
    assert "item.status =" in sql


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("status", "expected_status_clause"),
    [
        ("active", "recipe.is_active is true"),
        ("inactive", "recipe.is_active is false"),
        ("all", None),
    ],
)
async def test_list_paginated_applies_name_status_and_database_pagination(
    status, expected_status_clause
):
    session = CapturingSession()

    recipes, total = await RecipeRepository(session).list_paginated(
        offset=20,
        limit=10,
        q="ipa",
        status=status,
    )

    statement = session.data_statement
    count_sql = str(session.count_statement.compile(dialect=postgresql.dialect())).lower()
    sql = str(statement.compile(dialect=postgresql.dialect())).lower()
    where_sql = str(statement.whereclause.compile(dialect=postgresql.dialect())).lower()

    assert recipes == []
    assert total == 0
    assert statement._limit_clause.value == 10
    assert statement._offset_clause.value == 20
    assert "item.name ilike" in where_sql
    assert "deleted_at" not in where_sql
    if expected_status_clause:
        assert expected_status_clause in where_sql
    else:
        assert "recipe.is_active" not in where_sql
    assert "limit" in sql and "offset" in sql
    assert "volume_uom_symbol" in sql
    assert "recipe_ingredient" not in sql and "recipe_measurement" not in sql
    assert "count" in count_sql and "from (select" in count_sql
