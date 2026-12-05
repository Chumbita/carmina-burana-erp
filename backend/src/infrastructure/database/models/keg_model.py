from sqlalchemy import Boolean, Column, Integer, Numeric, String, TIMESTAMP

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
