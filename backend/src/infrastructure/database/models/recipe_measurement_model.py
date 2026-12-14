from sqlalchemy import BigInteger, Column, ForeignKey, Numeric, String

from src.infrastructure.database.base import Base
from sqlalchemy.orm import relationship


class RecipeMeasurementModel(Base):
    __tablename__ = "recipe_measurement"

    id = Column(BigInteger, primary_key=True, autoincrement=True, nullable=False)
    recipe_id = Column(BigInteger, ForeignKey("recipe.id", ondelete="RESTRICT"), nullable=False)
    name = Column(String(80), nullable=False)
    value = Column(Numeric(18, 6), nullable=False)
    unit = Column(String(30), nullable=False)

    recipe = relationship("RecipeModel", back_populates="measurements")
