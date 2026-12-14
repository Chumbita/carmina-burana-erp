from sqlalchemy import BigInteger, CheckConstraint, Column, ForeignKey, Integer, Numeric, TIMESTAMP, UniqueConstraint
from sqlalchemy.orm import relationship

from src.infrastructure.database.base import Base


class RecipeIngredientModel(Base):
    __tablename__ = "recipe_ingredient"
    __table_args__ = (
        CheckConstraint("quantity > 0", name="ck_recipe_ingredient_quantity_positive"),
        UniqueConstraint("recipe_id", "ingredient_item_id", name="uq_recipe_ingredient_item"),
    )

    id = Column(BigInteger, primary_key=True, autoincrement=True, nullable=False)
    recipe_id = Column(BigInteger, ForeignKey("recipe.id", ondelete="RESTRICT"), nullable=False)
    ingredient_item_id = Column(BigInteger, ForeignKey("item.id"), nullable=False)
    quantity = Column(Numeric(18, 6), nullable=False)
    uom_id = Column(Integer, ForeignKey("uom.id"), nullable=False)
    created_at = Column(TIMESTAMP, nullable=False)

    recipe = relationship("RecipeModel", back_populates="ingredients")
    ingredient_item = relationship("ItemModel", foreign_keys=[ingredient_item_id])
    uom = relationship("UomModel", foreign_keys=[uom_id])
