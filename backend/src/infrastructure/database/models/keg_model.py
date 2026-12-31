from sqlalchemy import BigInteger, Boolean, Column, Date, ForeignKey, Index, Integer, Numeric, String, TIMESTAMP, text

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

    is_fillable = Column(Boolean, nullable=False, default=False, server_default=text("false"))
    closes_fill = Column(Boolean, nullable=False, default=False, server_default=text("false"))


class KegLocationModel(_KegCatalogColumns, Base):
    __tablename__ = "keg_location"

    kind = Column(String(10), nullable=False, default="own")


class KegCapacityModel(_KegCatalogColumns, Base):
    __tablename__ = "keg_capacity"

    liters = Column(Numeric(6, 2), nullable=False, unique=True)


class KegModel(Base):
    """One physical keg of the fleet; `code` is fixed for life."""

    __tablename__ = "keg"

    id = Column(Integer, primary_key=True, autoincrement=True)
    code = Column(String(20), nullable=False, unique=True)
    capacity_id = Column(Integer, ForeignKey("keg_capacity.id"), nullable=False)
    state_id = Column(Integer, ForeignKey("keg_state.id"), nullable=False)
    location_id = Column(Integer, ForeignKey("keg_location.id"), nullable=False)
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(TIMESTAMP, nullable=False)
    updated_at = Column(TIMESTAMP, nullable=True)


class KegFillModel(Base):
    """One fill of one keg with one lot. Append-only: closing sets `emptied_at`."""

    __tablename__ = "keg_fill"
    __table_args__ = (
        Index("uq_keg_fill_open_keg", "keg_id", unique=True, postgresql_where=text("emptied_at IS NULL")),
    )

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    keg_id = Column(Integer, ForeignKey("keg.id"), nullable=False, index=True)
    lot_id = Column(BigInteger, ForeignKey("inventory_lot.id"), nullable=False, index=True)
    production_order_id = Column(BigInteger, ForeignKey("production_order.id"), nullable=False)
    transfer_date = Column(Date, nullable=False)
    emptied_at = Column(TIMESTAMP, nullable=True)
    created_at = Column(TIMESTAMP, nullable=False)


class KegMovementModel(Base):
    """Append-only history of a keg's state and location changes, with who made them."""

    __tablename__ = "keg_movement"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    keg_id = Column(Integer, ForeignKey("keg.id"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    from_state_id = Column(Integer, ForeignKey("keg_state.id"), nullable=False)
    to_state_id = Column(Integer, ForeignKey("keg_state.id"), nullable=False)
    from_location_id = Column(Integer, ForeignKey("keg_location.id"), nullable=False)
    to_location_id = Column(Integer, ForeignKey("keg_location.id"), nullable=False)
    emptied = Column(Boolean, nullable=False, default=False)
    created_at = Column(TIMESTAMP, nullable=False)
