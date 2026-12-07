from typing import Optional, Sequence

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from src.domain.entities.recipe import Recipe, RecipeIngredient, RecipeMeasurement
from src.domain.exceptions.recipe_exceptions import (
    RecipeNotFoundException,
    RecipeVersionConflictException,
)
from src.infrastructure.database.models.recipe_ingredient_model import RecipeIngredientModel
from src.infrastructure.database.models.recipe_measurement_model import RecipeMeasurementModel
from src.infrastructure.database.models.recipe_model import RecipeModel
from src.infrastructure.database.models.production_order_model import ProductionOrderModel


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

    async def list_active(self) -> Sequence[Recipe]:
        result = await self._session.execute(
            select(RecipeModel)
            .where(RecipeModel.is_active.is_(True), RecipeModel.deleted_at.is_(None))
            .options(*self._options())
            .order_by(RecipeModel.created_at.desc())
        )
        return [self._to_entity(model) for model in result.scalars().all()]

    async def has_production_references(self, recipe_id: int) -> bool:
        result = await self._session.execute(
            select(ProductionOrderModel.id)
            .where(ProductionOrderModel.recipe_version_id == recipe_id)
            .limit(1)
        )
        return result.scalar_one_or_none() is not None
