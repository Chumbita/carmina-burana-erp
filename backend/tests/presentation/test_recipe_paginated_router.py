from datetime import datetime
from decimal import Decimal
from fastapi import FastAPI
from fastapi.testclient import TestClient

from src.application.dtos.recipe.recipe_responses_dtos import (
    RecipeBeerOptionResponse,
    RecipeFormOptionsResponse,
    RecipeIngredientOptionResponse,
    RecipeUomOptionResponse,
)
from src.presentation.api.routes.recipe_router import router
from src.presentation.dependencies.use_cases.recipe import (
    get_list_recipe_form_options_use_case,
    get_list_recipes_paginated_use_case,
)
from src.shared.pagination import Page, PaginationParams


NOW = datetime(2026, 12, 9, 12, 0, 0)


def recipe_summary(*, is_active=True):
    return {
        "id": 1,
        "beer_name": "IPA",
        "version": 2,
        "is_active": is_active,
        "reference_quantity": Decimal("100"),
        "expected_quantity": Decimal("90"),
        "volume_uom_symbol": "L",
        "valid_from": NOW,
    }


class RecipeFormOptionsStub:
    async def execute(self):
        return RecipeFormOptionsResponse(
            beers=[RecipeBeerOptionResponse(id=10, name="IPA")],
            volume_uoms=[RecipeUomOptionResponse(id=2, name="Liter", symbol="L")],
            ingredients=[
                RecipeIngredientOptionResponse(
                    item_id=22,
                    name="Malta Pilsen",
                    category="Malta",
                    uom_id=3,
                    uom_symbol="kg",
                )
            ],
        )


class PaginatedListStub:
    def __init__(self):
        self.calls = []

    async def execute(self, params, *, q=None, status="active"):
        self.calls.append({"params": params, "q": q, "status": status})
        return Page(
            items=[recipe_summary(is_active=status != "inactive")],
            total_items=1,
            params=params,
        )


def make_client():
    app = FastAPI()
    app.include_router(router)
    use_case = PaginatedListStub()
    app.dependency_overrides[get_list_recipes_paginated_use_case] = lambda: use_case
    app.dependency_overrides[get_list_recipe_form_options_use_case] = (
        lambda: RecipeFormOptionsStub()
    )
    return TestClient(app), use_case


def test_recipe_form_options_returns_only_selectable_beers_and_volume_uoms():
    client, _ = make_client()

    response = client.get("/recipes/options")

    assert response.status_code == 200
    assert response.json() == {
        "beers": [{"id": 10, "name": "IPA"}],
        "volume_uoms": [{"id": 2, "name": "Liter", "symbol": "L"}],
        "ingredients": [
            {
                "item_id": 22,
                "name": "Malta Pilsen",
                "category": "Malta",
                "uom_id": 3,
                "uom_symbol": "kg",
            }
        ],
    }


def test_paginated_recipe_list_defaults_to_active_and_returns_summary_pagination():
    client, use_case = make_client()

    response = client.get("/recipes/paginated")

    assert response.status_code == 200
    payload = response.json()
    assert payload["data"][0]["is_active"] is True
    assert set(payload["data"][0]) == {
        "id",
        "beer_name",
        "version",
        "is_active",
        "reference_quantity",
        "expected_quantity",
        "volume_uom_symbol",
        "valid_from",
    }
    assert "ingredients" not in payload["data"][0]
    assert payload["pagination"] == {
        "page": 1,
        "page_size": 20,
        "total_items": 1,
        "total_pages": 1,
    }
    assert use_case.calls == [
        {"params": PaginationParams(page=1, page_size=20), "q": None, "status": "active"}
    ]


def test_paginated_recipe_list_passes_search_status_and_page_to_use_case():
    client, use_case = make_client()

    response = client.get(
        "/recipes/paginated?page=2&page_size=5&q=ipa&status=inactive"
    )

    assert response.status_code == 200
    assert response.json()["data"][0]["is_active"] is False
    assert use_case.calls == [
        {"params": PaginationParams(page=2, page_size=5), "q": "ipa", "status": "inactive"}
    ]
