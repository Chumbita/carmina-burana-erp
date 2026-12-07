from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    Column,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    TIMESTAMP,
    UniqueConstraint,
    text,
)
from sqlalchemy.orm import relationship

from src.infrastructure.database.base import Base


class RecipeModel(Base):
    __tablename__ = "recipe"
    __table_args__ = (
        UniqueConstraint("beer_id", "version", name="uq_recipe_beer_version"),
        CheckConstraint("version >= 1", name="ck_recipe_version_positive"),
        CheckConstraint("reference_quantity > 0", name="ck_recipe_reference_positive"),
        CheckConstraint("expected_quantity > 0", name="ck_recipe_expected_positive"),
        Index(
            "uq_recipe_active_beer",
            "beer_id",
            unique=True,
            postgresql_where=text("is_active = true AND deleted_at IS NULL"),
        ),
    )

    id = Column(BigInteger, primary_key=True, autoincrement=True, nullable=False)
    beer_id = Column(BigInteger, ForeignKey("beer.item_id"), nullable=False)
    version = Column(Integer, nullable=False)
    is_active = Column(Boolean, nullable=False, default=True)
    reference_quantity = Column(Numeric(14, 6), nullable=False)
    expected_quantity = Column(Numeric(14, 6), nullable=False)
    volume_uom_id = Column(Integer, ForeignKey("uom.id"), nullable=False)
    valid_from = Column(TIMESTAMP, nullable=False)
    valid_to = Column(TIMESTAMP, nullable=True)
    created_at = Column(TIMESTAMP, nullable=False)
    deleted_at = Column(TIMESTAMP, nullable=True)

    beer = relationship("BeerModel", foreign_keys=[beer_id])
    volume_uom = relationship("UomModel", foreign_keys=[volume_uom_id])
    ingredients = relationship(
        "RecipeIngredientModel",
        back_populates="recipe",
        cascade="all, delete-orphan",
        lazy="selectin",
    )
    measurements = relationship(
        "RecipeMeasurementModel",
        back_populates="recipe",
        cascade="all, delete-orphan",
        lazy="selectin",
    )
