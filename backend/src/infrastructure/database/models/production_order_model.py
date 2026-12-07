from sqlalchemy import (
    Column,
    BigInteger,
    CheckConstraint,
    Numeric,
    VARCHAR,
    Date,
    TIMESTAMP,
    ForeignKey,
    Index,
)
from sqlalchemy.orm import relationship

from src.infrastructure.database.base import Base


class ProductionConsumptionModel(Base):
    __tablename__ = "production_consumption"

    id                  = Column(BigInteger,     primary_key=True, autoincrement=True, nullable=False)
    production_order_id = Column(BigInteger,     ForeignKey("production_order.id"), nullable=False)
    item_id             = Column(BigInteger,     ForeignKey("item.id"), nullable=False)
    lot_id              = Column(BigInteger,     ForeignKey("inventory_lot.id"), nullable=False)
    quantity            = Column(Numeric(14, 6), nullable=False)
    created_at          = Column(TIMESTAMP,      nullable=False)

    production_order = relationship("ProductionOrderModel", back_populates="consumptions")


class ProductionOutputModel(Base):
    __tablename__ = "production_output"

    id                  = Column(BigInteger,     primary_key=True, autoincrement=True, nullable=False)
    production_order_id = Column(BigInteger,     ForeignKey("production_order.id"), nullable=False)
    item_id             = Column(BigInteger,     ForeignKey("item.id"), nullable=False)
    lot_id              = Column(BigInteger,     ForeignKey("inventory_lot.id"), nullable=False)
    quantity            = Column(Numeric(14, 6), nullable=False)
    created_at          = Column(TIMESTAMP,      nullable=False)

    production_order = relationship("ProductionOrderModel", back_populates="outputs")


class ProductionOrderModel(Base):
    __tablename__ = "production_order"
    __table_args__ = (
        Index("ix_production_order_recipe_version_id", "recipe_version_id"),
        CheckConstraint(
            "(bom_id IS NOT NULL AND recipe_version_id IS NULL) OR "
            "(bom_id IS NULL AND recipe_version_id IS NOT NULL)",
            name="ck_production_order_one_recipe_source",
        ),
    )

    id                = Column(BigInteger,     primary_key=True, autoincrement=True, nullable=False)
    item_id           = Column(BigInteger,     ForeignKey("item.id"), nullable=False)
    bom_id            = Column(BigInteger,     ForeignKey("bom.id"), nullable=True)
    recipe_version_id = Column(BigInteger,     ForeignKey("recipe.id", ondelete="RESTRICT"), nullable=True)
    planned_quantity  = Column(Numeric(14, 4), nullable=False)
    produced_quantity = Column(Numeric(14, 4), nullable=False, default=0)
    status            = Column(VARCHAR(20),    nullable=False, default="PLANNED")
    schedule_date     = Column(Date,           nullable=True)
    completed_at      = Column(TIMESTAMP,      nullable=True)
    description       = Column(VARCHAR(255),   nullable=True)
    created_at        = Column(TIMESTAMP,      nullable=False)

    consumptions = relationship("ProductionConsumptionModel", back_populates="production_order", cascade="all, delete-orphan")
    outputs      = relationship("ProductionOutputModel",      back_populates="production_order", cascade="all, delete-orphan")