from sqlalchemy import BigInteger, Boolean, Column, Date, ForeignKey, Integer, Numeric, String, TIMESTAMP

from src.infrastructure.database.base import Base


class _KegCatalogColumns:
    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String(60), nullable=False, unique=True)
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(TIMESTAMP, nullable=False)
    updated_at = Column(TIMESTAMP, nullable=True)
    deleted_at = Column(TIMESTAMP, nullable=True)


class KegStateModel(_KegCatalogColumns, Base):
    __tablename__ = "keg_state"


class KegLocationModel(_KegCatalogColumns, Base):
    __tablename__ = "keg_location"

    kind = Column(String(10), nullable=False, default="own")


class KegCapacityModel(_KegCatalogColumns, Base):
    __tablename__ = "keg_capacity"

    liters = Column(Numeric(6, 2), nullable=False, unique=True)


class KegModel(Base):
    __tablename__ = "keg"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    code = Column(String(120), nullable=False, unique=True)
    lot_id = Column(BigInteger, ForeignKey("inventory_lot.id"), nullable=False, index=True)
    production_order_id = Column(BigInteger, ForeignKey("production_order.id"), nullable=False)
    capacity_id = Column(Integer, ForeignKey("keg_capacity.id"), nullable=False)
    state_id = Column(Integer, ForeignKey("keg_state.id"), nullable=False)
    location_id = Column(Integer, ForeignKey("keg_location.id"), nullable=False)
    transfer_date = Column(Date, nullable=False)
    created_at = Column(TIMESTAMP, nullable=False)
