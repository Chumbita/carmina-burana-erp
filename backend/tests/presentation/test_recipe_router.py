from datetime import datetime
from decimal import Decimal

from fastapi import FastAPI
from fastapi.testclient import TestClient

from src.application.dtos.recipe.recipe_responses_dtos import (
    RecipeIngredientResponse,
    RecipeMeasurementResponse,
    RecipeResponse,
    ScaledRecipeIngredientResponse,
    ScaledRecipeResponse,
)
from src.domain.entities.user import User
from src.domain.exceptions.recipe_exceptions import (
    RecipeNotFoundException,
    RecipeVersionReferencedException,
)
from src.presentation.api.routes.recipe_router import router
from src.presentation.dependencies.auth import get_current_user
from src.presentation.dependencies.use_cases.recipe import (
    get_create_recipe_use_case,
    get_delete_recipe_use_case,
    get_edit_recipe_use_case,
    get_list_active_recipes_use_case,
    get_list_recipe_versions_use_case,
    get_recipe_by_id_use_case,
    get_scale_recipe_use_case,
)
from src.presentation.exception_handlers.exception_handlers import register_exception_handlers


NOW = datetime(2026, 1, 10, 12, 0, 0)


def recipe_response(version=1):
    return RecipeResponse(
        id=version,
        beer_id=10,
        beer_name="IPA",
        version=version,
        is_active=True,
        reference_quantity=Decimal("100"),
        expected_quantity=Decimal("90"),
        volume_uom_id=2,
        volume_uom_symbol="L",
        valid_from=NOW,
        valid_to=None,
        created_at=NOW,
        ingredients=[
            RecipeIngredientResponse(
                id=1,
                ingredient_item_id=20,
                ingredient_item_name="Malt",
                quantity=Decimal("25.5"),
                uom_id=3,
                uom_symbol="kg",
            )
        ],
        measurements=[
            RecipeMeasurementResponse(id=1, name="ABV", value=Decimal("5.2"), unit="%")
        ],
    )


class CreateStub:
    def __init__(self):
        self.command = None

    async def execute(self, command, user_id=None):
        self.command = command
        return recipe_response()


class ListStub:
    async def execute(self, beer_id=None):
        return [recipe_response(2), recipe_response(1)]


class GetStub:
    async def execute(self, recipe_id):
        if recipe_id == 999:
            raise RecipeNotFoundException(recipe_id)
        return recipe_response()


class EditStub:
    def __init__(self):
        self.recipe_id = None

    async def execute(self, recipe_id, command):
        self.recipe_id = recipe_id
        return recipe_response(2)


class DeleteStub:
    def __init__(self, *, referenced=False):
        self.referenced = referenced

    async def execute(self, recipe_id):
        if self.referenced:
            raise RecipeVersionReferencedException(recipe_id)


class ScaleStub:
    async def execute(self, recipe_id, target_quantity, target_uom_id):
        return ScaledRecipeResponse(
            recipe_id=recipe_id,
            version=2,
            target_quantity=target_quantity,
            target_uom_id=target_uom_id,
            target_uom_symbol="ml",
            expected_output_quantity=Decimal("180000"),
            ingredients=[
                ScaledRecipeIngredientResponse(
                    ingredient_item_id=20,
                    ingredient_item_name="Malt",
                    quantity=Decimal("51"),
                    uom_id=3,
                    uom_symbol="kg",
                )
            ],
        )


def make_client():
    app = FastAPI()
    register_exception_handlers(app)
    app.include_router(router)
    create = CreateStub()
    edit = EditStub()
    app.dependency_overrides[get_create_recipe_use_case] = lambda: create
    app.dependency_overrides[get_delete_recipe_use_case] = lambda: DeleteStub()
    app.dependency_overrides[get_edit_recipe_use_case] = lambda: edit
    app.dependency_overrides[get_scale_recipe_use_case] = lambda: ScaleStub()
    app.dependency_overrides[get_list_active_recipes_use_case] = lambda: ListStub()
    app.dependency_overrides[get_list_recipe_versions_use_case] = lambda: ListStub()
    app.dependency_overrides[get_recipe_by_id_use_case] = lambda: GetStub()
    app.dependency_overrides[get_current_user] = lambda: User(id=1, username="admin")
    return TestClient(app), create


def payload():
    return {
        "beer_id": 10,
        "reference_quantity": "100",
        "expected_quantity": "90",
        "volume_uom_id": 2,
        "ingredients": [
            {"ingredient_item_id": 20, "quantity": "25.5", "uom_id": 3}
        ],
        "measurements": [{"name": "ABV", "value": "5.2", "unit": "%"}],
    }


def test_create_recipe_endpoint_returns_complete_version():
    client, create = make_client()

    response = client.post("/recipes", json=payload())

    assert response.status_code == 201, response.text
    body = response.json()
    assert body["beer_name"] == "IPA"
    assert body["version"] == 1
    assert body["reference_quantity"] == "100"
    assert body["ingredients"][0]["ingredient_item_name"] == "Malt"
    assert body["measurements"][0]["name"] == "ABV"
    assert create.command.beer_id == 10


def test_list_active_and_version_history_endpoints():
    client, _ = make_client()

    active = client.get("/recipes")
    history = client.get("/recipes/beers/10/versions")

    assert active.status_code == 200
    assert isinstance(active.json(), list)
    assert [row["version"] for row in active.json()] == [2, 1]
    assert history.status_code == 200
    assert [row["version"] for row in history.json()] == [2, 1]


def test_get_recipe_endpoint_returns_snapshot_and_not_found():
    client, _ = make_client()

    detail = client.get("/recipes/1")
    missing = client.get("/recipes/999")

    assert detail.status_code == 200
    assert detail.json()["expected_quantity"] == "90"
    assert missing.status_code == 404


def test_delete_recipe_endpoint_is_soft_delete_route_and_reference_conflict_is_409():
    client, _ = make_client()

    deleted = client.delete("/recipes/1")
    assert deleted.status_code == 204

    app = FastAPI()
    register_exception_handlers(app)
    app.include_router(router)
    app.dependency_overrides[get_delete_recipe_use_case] = lambda: DeleteStub(referenced=True)
    app.dependency_overrides[get_current_user] = lambda: User(id=1, username="admin")
    referenced = TestClient(app).delete("/recipes/1")
    assert referenced.status_code == 409


def test_edit_recipe_endpoint_creates_successor_and_scale_returns_coherent_uoms():
    client, _ = make_client()

    edited = client.put("/recipes/1", json=payload())
    scaled = client.post(
        "/recipes/2/scale",
        json={"target_quantity": "200000", "target_uom_id": 4},
    )

    assert edited.status_code == 200
    assert edited.json()["version"] == 2
    assert scaled.status_code == 200
    assert scaled.json()["target_uom_symbol"] == "ml"
    assert scaled.json()["expected_output_quantity"] == "180000"
    assert scaled.json()["ingredients"][0]["quantity"] == "51"
    assert scaled.json()["ingredients"][0]["uom_symbol"] == "kg"


def test_create_recipe_endpoint_rejects_non_positive_reference_quantity():
    client, create = make_client()
    body = payload()
    body["reference_quantity"] = "0"

    response = client.post("/recipes", json=body)

    assert response.status_code == 422
    assert create.command is None
