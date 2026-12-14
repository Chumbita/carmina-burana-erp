from datetime import datetime
from decimal import Decimal
from types import SimpleNamespace

from fastapi import FastAPI
from fastapi.testclient import TestClient

from src.application.dtos.recipe.recipe_responses_dtos import (
    RecipeBeerOptionResponse,
    RecipeFormOptionsResponse,
    RecipeIngredientOptionResponse,
    RecipeUomOptionResponse,
)
from src.domain.entities.user import User
from src.infrastructure.database.deps import get_db
from src.infrastructure.security.jwt_handler import JWTHandler
from src.presentation.api.routes.recipe_router import router
from src.presentation.dependencies.auth import get_current_user
from src.presentation.dependencies.use_cases.recipe import (
    get_list_recipe_versions_use_case,
    get_recipe_by_id_use_case,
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
    def __init__(self):
        self.available_for_new_recipe = False
        self.include_inactive_ingredients = False

    async def execute(
        self, *, available_for_new_recipe=False, include_inactive_ingredients=False
    ):
        self.available_for_new_recipe = available_for_new_recipe
        self.include_inactive_ingredients = include_inactive_ingredients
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
    recipe_options = RecipeFormOptionsStub()
    app.state.recipe_options = recipe_options
    app.dependency_overrides[get_list_recipe_form_options_use_case] = (
        lambda: recipe_options
    )
    app.dependency_overrides[get_current_user] = lambda: User(id=1, username="admin")
    return TestClient(app), use_case


class AuthResult:
    def scalar_one_or_none(self):
        return SimpleNamespace(
            id=1,
            username="admin",
            full_name="Admin",
            password="hashed",
            role="admin",
            is_active=True,
            created_at=NOW,
        )


class AuthSession:
    async def execute(self, _statement):
        return AuthResult()


class EmptyListStub:
    async def execute(self, *_args, **_kwargs):
        return []


class RecipeDetailStub:
    async def execute(self, recipe_id):
        return {
            "id": recipe_id,
            "beer_id": 10,
            "beer_name": "IPA",
            "version": 1,
            "is_active": True,
            "reference_quantity": Decimal("100"),
            "expected_quantity": Decimal("90"),
            "volume_uom_id": 2,
            "volume_uom_symbol": "L",
            "valid_from": NOW,
            "valid_to": None,
            "created_at": NOW,
            "ingredients": [],
            "measurements": [],
        }


def make_bearer_client():
    app = FastAPI()
    app.include_router(router)
    app.dependency_overrides[get_db] = lambda: AuthSession()
    app.dependency_overrides[get_list_recipes_paginated_use_case] = (
        lambda: PaginatedListStub()
    )
    app.dependency_overrides[get_list_recipe_form_options_use_case] = (
        lambda: RecipeFormOptionsStub()
    )
    app.dependency_overrides[get_list_recipe_versions_use_case] = (
        lambda: EmptyListStub()
    )
    app.dependency_overrides[get_recipe_by_id_use_case] = (
        lambda: RecipeDetailStub()
    )
    return TestClient(app)


def test_all_recipe_get_routes_require_and_accept_a_bearer_token():
    client = make_bearer_client()
    token = JWTHandler().create_access_token(user_id=1, username="admin")
    get_paths = [
        "/recipes/paginated",
        "/recipes/options",
        "/recipes/beers/10/versions",
        "/recipes/1",
    ]

    for path in get_paths:
        unauthenticated = client.get(path)
        assert unauthenticated.status_code == 401, path
        assert unauthenticated.headers["www-authenticate"] == "Bearer"

        authenticated = client.get(
            path, headers={"Authorization": f"Bearer {token}"}
        )
        assert authenticated.status_code == 200, f"{path}: {authenticated.text}"


def test_recipe_form_options_returns_only_selectable_beers_and_volume_uoms():
    client, _ = make_client()

    response = client.get("/recipes/options")

    assert response.status_code == 200
    assert client.app.state.recipe_options.available_for_new_recipe is False
    assert client.app.state.recipe_options.include_inactive_ingredients is False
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


def test_recipe_options_include_inactive_categories_for_detail_pages():
    client, _ = make_client()

    response = client.get("/recipes/options?include_inactive_ingredients=true")

    assert response.status_code == 200
    assert client.app.state.recipe_options.include_inactive_ingredients is True


def test_recipe_options_can_filter_beers_for_new_recipes():
    client, _ = make_client()

    response = client.get("/recipes/options?available_for_new_recipe=true")

    assert response.status_code == 200
    assert client.app.state.recipe_options.available_for_new_recipe is True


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
