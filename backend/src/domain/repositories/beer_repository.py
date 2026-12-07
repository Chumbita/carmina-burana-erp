from typing import Protocol


class IBeerRepository(Protocol):
    async def exists(self, beer_id: int) -> bool: ...
