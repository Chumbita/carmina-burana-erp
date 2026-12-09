from typing import Optional, Sequence

from sqlalchemy import func, literal, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from src.domain.entities.recipe import Recipe, RecipeIngredient, RecipeMeasurement
from src.domain.exceptions.recipe_exceptions import (
    RecipeNotFoundException,
    RecipeVersionConflictException,
)
from src.domain.value_objects.uom_type import UomType
from src.infrastructure.database.models.beer_model import BeerModel
from src.infrastructure.database.models.item_model import ItemModel
from src.infrastructure.database.models.item_type_model import ItemTypeModel
from src.infrastructure.database.models.packaging_supply_model import PackagingSupplyModel
from src.infrastructure.database.models.recipe_ingredient_model import RecipeIngredientModel
from src.infrastructure.database.models.recipe_measurement_model import RecipeMeasurementModel
from src.infrastructure.database.models.recipe_model import RecipeModel
from src.infrastructure.database.models.supply_model import SupplyModel
from src.infrastructure.database.models.uom_model import UomModel
from src.infrastructure.database.models.production_order_model import ProductionOrderModel
from src.infrastructure.database.pagination import paginate


class RecipeRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    @staticmethod
    def _to_entity(model: RecipeModel) -> Recipe:
        return Recipe(
            id=model.id,
            beer_id=model.beer_id,
            version=model.version,
            is_active=model.is_active,
            reference_quantity=model.reference_quantity,
            expected_quantity=model.expected_quantity,
            volume_uom_id=model.volume_uom_id,
            valid_from=model.valid_from,
            valid_to=model.valid_to,
            created_at=model.created_at,
            deleted_at=model.deleted_at,
            ingredients=[
                RecipeIngredient(
                    id=line.id,
                    recipe_id=line.recipe_id,
                    ingredient_item_id=line.ingredient_item_id,
                    quantity=line.quantity,
                    uom_id=line.uom_id,
                    created_at=line.created_at,
                )
                for line in model.ingredients
            ],
            measurements=[
                RecipeMeasurement(
                    id=measurement.id,
                    recipe_id=measurement.recipe_id,
                    name=measurement.name,
                    value=measurement.value,
                    unit=measurement.unit,
                )
                for measurement in model.measurements
            ],
        )

    @staticmethod
    def _to_model(recipe: Recipe) -> RecipeModel:
        model = RecipeModel(
            id=recipe.id,
            beer_id=recipe.beer_id,
            version=recipe.version,
            is_active=recipe.is_active,
            reference_quantity=recipe.reference_quantity,
            expected_quantity=recipe.expected_quantity,
            volume_uom_id=recipe.volume_uom_id,
            valid_from=recipe.valid_from,
            valid_to=recipe.valid_to,
            created_at=recipe.created_at,
            deleted_at=recipe.deleted_at,
        )
        model.ingredients = [
            RecipeIngredientModel(
                id=line.id,
                recipe_id=line.recipe_id,
                ingredient_item_id=line.ingredient_item_id,
                quantity=line.quantity,
                uom_id=line.uom_id,
                created_at=line.created_at,
            )
            for line in recipe.ingredients
        ]
        model.measurements = [
            RecipeMeasurementModel(
                id=measurement.id,
                recipe_id=measurement.recipe_id,
                name=measurement.name,
                value=measurement.value,
                unit=measurement.unit,
            )
            for measurement in recipe.measurements
        ]
        return model

    @staticmethod
    def _options():
        return (
            selectinload(RecipeModel.ingredients),
            selectinload(RecipeModel.measurements),
        )

    async def add(self, recipe: Recipe) -> None:
        model = self._to_model(recipe)
        self._session.add(model)
        try:
            await self._session.flush()
        except IntegrityError as exc:
            raise RecipeVersionConflictException(recipe.beer_id) from exc

        recipe.id = model.id
        for entity, persisted in zip(recipe.ingredients, model.ingredients):
            entity.id = persisted.id
            entity.recipe_id = model.id
        for entity, persisted in zip(recipe.measurements, model.measurements):
            entity.id = persisted.id
            entity.recipe_id = model.id

    async def save(self, recipe: Recipe) -> None:
        result = await self._session.execute(
            select(RecipeModel).where(RecipeModel.id == recipe.id)
        )
        model = result.scalar_one_or_none()
        if model is None:
            raise RecipeNotFoundException(recipe.id)

        model.is_active = recipe.is_active
        model.valid_to = recipe.valid_to
        model.deleted_at = recipe.deleted_at
        await self._session.flush()

    async def get_by_id(
        self, recipe_id: int, *, for_update: bool = False
    ) -> Optional[Recipe]:
        statement = (
            select(RecipeModel)
            .where(RecipeModel.id == recipe_id, RecipeModel.deleted_at.is_(None))
            .options(*self._options())
        )
        if for_update:
            statement = statement.with_for_update()
        result = await self._session.execute(statement)
        model = result.scalar_one_or_none()
        return self._to_entity(model) if model else None

    async def get_detail_by_id(self, recipe_id: int) -> Optional[Recipe]:
        result = await self._session.execute(
            select(RecipeModel)
            .where(RecipeModel.id == recipe_id)
            .options(*self._options())
        )
        model = result.scalar_one_or_none()
        return self._to_entity(model) if model else None

    async def get_active_by_beer_id(
        self, beer_id: int, *, for_update: bool = False
    ) -> Optional[Recipe]:
        statement = (
            select(RecipeModel)
            .where(
                RecipeModel.beer_id == beer_id,
                RecipeModel.is_active.is_(True),
                RecipeModel.deleted_at.is_(None),
            )
            .options(*self._options())
        )
        if for_update:
            statement = statement.with_for_update()
        result = await self._session.execute(statement)
        model = result.scalar_one_or_none()
        return self._to_entity(model) if model else None

    async def get_latest_by_beer_id(
        self, beer_id: int, *, for_update: bool = False
    ) -> Optional[Recipe]:
        statement = (
            select(RecipeModel)
            .where(RecipeModel.beer_id == beer_id)
            .options(*self._options())
            .order_by(RecipeModel.version.desc())
            .limit(1)
        )
        if for_update:
            statement = statement.with_for_update()
        result = await self._session.execute(statement)
        model = result.scalar_one_or_none()
        return self._to_entity(model) if model else None

    async def list_by_beer_id(self, beer_id: int) -> Sequence[Recipe]:
        result = await self._session.execute(
            select(RecipeModel)
            .where(RecipeModel.beer_id == beer_id, RecipeModel.deleted_at.is_(None))
            .options(*self._options())
            .order_by(RecipeModel.version.desc())
        )
        return [self._to_entity(model) for model in result.scalars().all()]

    async def list_beer_options(
        self, *, available_for_new_recipe: bool = False
    ) -> Sequence[tuple[int, str]]:
        statement = (
            select(BeerModel.item_id, ItemModel.name)
            .join(ItemModel, ItemModel.id == BeerModel.item_id)
            .where(ItemModel.deleted_at.is_(None))
            .order_by(ItemModel.name.asc(), BeerModel.item_id.asc())
        )
        if available_for_new_recipe:
            active_recipe_exists = (
                select(RecipeModel.id)
                .where(
                    RecipeModel.beer_id == BeerModel.item_id,
                    RecipeModel.is_active.is_(True),
                    RecipeModel.deleted_at.is_(None),
                )
                .exists()
            )
            statement = statement.where(~active_recipe_exists)

        result = await self._session.execute(statement)
        return [(row.item_id, row.name) for row in result.all()]

    async def list_volume_uom_options(self) -> Sequence[tuple[int, str, str]]:
        result = await self._session.execute(
            select(UomModel.id, UomModel.name, UomModel.symbol)
            .where(UomModel.uom_type == UomType.VOLUME.value)
            .order_by(UomModel.name.asc(), UomModel.id.asc())
        )
        return [(row.id, row.name, row.symbol) for row in result.all()]

    async def list_ingredient_options(self) -> Sequence[tuple[int, str, str, int, str]]:
        category = func.coalesce(
            SupplyModel.supply_category,
            PackagingSupplyModel.packaging_type,
            literal("Otro"),
        ).label("category")
        result = await self._session.execute(
            select(
                ItemModel.id.label("item_id"),
                ItemModel.name,
                category,
                ItemModel.base_uom_id.label("uom_id"),
                UomModel.symbol.label("uom_symbol"),
            )
            .join(ItemTypeModel, ItemModel.item_type_id == ItemTypeModel.id)
            .outerjoin(SupplyModel, SupplyModel.item_id == ItemModel.id)
            .outerjoin(PackagingSupplyModel, PackagingSupplyModel.item_id == ItemModel.id)
            .join(UomModel, UomModel.id == ItemModel.base_uom_id)
            .where(ItemModel.status == "ACTIVE")
            .order_by(ItemModel.name.asc(), ItemModel.id.asc())
        )
        return [
            (row.item_id, row.name, row.category, row.uom_id, row.uom_symbol)
            for row in result.all()
        ]

    async def list_paginated(
        self,
        *,
        offset: int,
        limit: int,
        q: str | None,
        status: str,
    ) -> tuple[Sequence[dict], int]:
        statement = (
            select(
                RecipeModel.id,
                ItemModel.name.label("beer_name"),
                RecipeModel.version,
                RecipeModel.is_active,
                RecipeModel.reference_quantity,
                RecipeModel.expected_quantity,
                UomModel.symbol.label("volume_uom_symbol"),
                RecipeModel.valid_from,
            )
            .join(ItemModel, ItemModel.id == RecipeModel.beer_id)
            .join(UomModel, UomModel.id == RecipeModel.volume_uom_id)
            .order_by(RecipeModel.created_at.desc(), RecipeModel.id.desc())
        )
        if status == "active":
            statement = statement.where(RecipeModel.is_active.is_(True))
        elif status == "inactive":
            statement = statement.where(RecipeModel.is_active.is_(False))
        if q:
            statement = statement.where(ItemModel.name.ilike(f"%{q.strip()}%"))

        rows, total = await paginate(
            self._session,
            statement,
            offset=offset,
            limit=limit,
        )
        items = [dict(row._mapping) for row in rows]
        return items, total

    async def has_production_references(self, recipe_id: int) -> bool:
        result = await self._session.execute(
            select(ProductionOrderModel.id)
            .where(ProductionOrderModel.recipe_version_id == recipe_id)
            .limit(1)
        )
        return result.scalar_one_or_none() is not None
