from sqlalchemy import BigInteger, Column, ForeignKey, Integer, Numeric, String, TIMESTAMP

from src.infrastructure.database.base import Base


class BeerModel(Base):
    __tablename__ = "beer"

    item_id = Column(BigInteger, ForeignKey("item.id"), primary_key=True, nullable=False)
    style = Column(String(255), nullable=False)
    abv = Column(Numeric(5, 2, asdecimal=False), nullable=False)
    ibu = Column(Integer, nullable=False)
    fermentation_days = Column(Integer, nullable=False)
    conditioning_days = Column(Integer, nullable=False)
    created_at = Column(TIMESTAMP, nullable=False)
    updated_at = Column(TIMESTAMP, nullable=True)
