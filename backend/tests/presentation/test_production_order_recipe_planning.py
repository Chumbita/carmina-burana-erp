from datetime import date, datetime
from decimal import Decimal

from fastapi import FastAPI
from fastapi.testclient import TestClient

from src.domain.entities.production_order import ProductionOrder
from src.domain.entities.user import User
from src.domain.value_objects.production_order_status import ProductionOrderStatus
from src.presentation.api.routes.production_order_router import router
from src.presentation.dependencies.auth import get_current_user
from src.presentation.dependencies.use_cases.production_order import get_plan_production_order_use_case


class PlanStub:
    def __init__(self):
        self.args = None

    async def execute(self, **kwargs):
        self.args = kwargs
        return ProductionOrder(
            id=3,
            item_id=kwargs["item_id"],
            bom_id=kwargs["bom_id"],
            recipe_version_id=kwargs["recipe_version_id"],
            planned_quantity=kwargs["planned_quantity"],
            created_at=datetime(2026, 12, 1),
            schedule_date=kwargs["schedule_date"],
            status=ProductionOrderStatus.PLANNED,
        )


def make_client():
    app = FastAPI()
    app.include_router(router)
    plan = PlanStub()
    app.dependency_overrides[get_plan_production_order_use_case] = lambda: plan
    app.dependency_overrides[get_current_user] = lambda: User(id=1, username="admin")
    return TestClient(app), plan


def test_recipe_planning_endpoint_persists_exact_recipe_version_reference():
    client, plan = make_client()

    response = client.post(
        "/production-orders/plan",
        json={
            "item_id": 10,
            "recipe_version_id": 7,
            "planned_quantity": "100",
            "schedule_date": "2026-12-01",
        },
    )

    assert response.status_code == 201, response.text
    assert response.json()["bom_id"] is None
    assert response.json()["recipe_version_id"] == 7
    assert plan.args["recipe_version_id"] == 7
    assert plan.args["bom_id"] is None


def test_existing_bom_planning_contract_remains_valid():
    client, plan = make_client()

    response = client.post(
        "/production-orders/plan",
        json={
            "item_id": 10,
            "bom_id": 4,
            "planned_quantity": "100",
            "schedule_date": "2026-12-01",
        },
    )

    assert response.status_code == 201
    assert response.json()["bom_id"] == 4
    assert response.json()["recipe_version_id"] is None
    assert plan.args["bom_id"] == 4


def test_legacy_bom_item_mismatch_keeps_bad_request_status():
    class MismatchPlan:
        async def execute(self, **kwargs):
            raise ValueError("item_id must match BOM parent_item_id")

    app = FastAPI()
    app.include_router(router)
    app.dependency_overrides[get_plan_production_order_use_case] = lambda: MismatchPlan()
    app.dependency_overrides[get_current_user] = lambda: User(id=1, username="admin")

    response = TestClient(app).post(
        "/production-orders/plan",
        json={
            "item_id": 10,
            "bom_id": 4,
            "planned_quantity": "100",
            "schedule_date": "2026-12-01",
        },
    )

    assert response.status_code == 400


def test_planning_requires_exactly_one_bom_or_recipe_version():
    client, _ = make_client()
    base = {
        "item_id": 10,
        "planned_quantity": "100",
        "schedule_date": "2026-12-01",
    }

    neither = client.post("/production-orders/plan", json=base)
    both = client.post(
        "/production-orders/plan",
        json={**base, "bom_id": 4, "recipe_version_id": 7},
    )

    assert neither.status_code == 422
    assert both.status_code == 422
