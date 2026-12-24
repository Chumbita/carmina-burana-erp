class KegCatalogEntryNotFoundError(Exception):
    def __init__(self, label: str, entry_id: int) -> None:
        self.entry_id = entry_id
        super().__init__(f"The {label} with id '{entry_id}' was not found.")


class DuplicateKegCatalogEntryError(Exception):
    def __init__(self, label: str, name: str) -> None:
        self.name = name
        super().__init__(f"A {label} named '{name}' already exists.")


class LotNotFillableError(Exception):
    def __init__(self, lot_id: int) -> None:
        self.lot_id = lot_id
        super().__init__(f"Lot '{lot_id}' does not come from a completed production order.")


class LotAlreadyFilledError(Exception):
    def __init__(self, lot_id: int) -> None:
        self.lot_id = lot_id
        super().__init__(f"Lot '{lot_id}' has already been filled into kegs.")


class KegNotFoundError(Exception):
    """Takes the keg id, or its code when the keg was looked up by code."""

    def __init__(self, keg_id: int | str) -> None:
        self.keg_id = keg_id
        if isinstance(keg_id, str):
            super().__init__(f"The keg '{keg_id}' was not found.")
        else:
            super().__init__(f"The keg with id '{keg_id}' was not found.")


class KegCodeTakenError(Exception):
    """Another registration took the same codes first; retrying picks the next free ones."""

    def __init__(self) -> None:
        super().__init__("Those keg codes were just taken by another registration. Try again.")


class NotEnoughKegsError(Exception):
    def __init__(self, liters, requested: int, available: int) -> None:
        self.requested = requested
        self.available = available
        super().__init__(
            f"{requested} kegs of {liters.normalize():f} L were requested but only {available} are available."
        )


class KegsTakenError(Exception):
    """Another fill or movement changed some of the same kegs first; retrying picks other available ones."""

    def __init__(self) -> None:
        super().__init__("Some of those kegs were just filled by someone else. Try again.")
