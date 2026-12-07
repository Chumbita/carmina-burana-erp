from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from src.infrastructure.database.models.beer_model import BeerModel


class BeerRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def exists(self, beer_id: int) -> bool:
        result = await self._session.execute(
            select(BeerModel.item_id).where(BeerModel.item_id == beer_id)
        )
        return result.scalar_one_or_none() is not None
