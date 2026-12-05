# ══════════════════════════════════════════════════════════════════════════════
# FILL KEGS
# Lots that can be filled into kegs. Filling itself is rebuilt on top of the
# keg fleet in T3.
# ══════════════════════════════════════════════════════════════════════════════

from typing import List

from src.domain.entities.keg import FillableLot
from src.domain.repositories.keg_repository import IFillableLotReader


class ListFillableLotsUseCase:
    def __init__(self, lots: IFillableLotReader) -> None:
        self._lots = lots

    async def execute(self) -> List[FillableLot]:
        return await self._lots.list_unfilled()
