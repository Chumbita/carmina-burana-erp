class KegCatalogEntryNotFoundError(Exception):
    def __init__(self, label: str, entry_id: int) -> None:
        self.entry_id = entry_id
        super().__init__(f"The {label} with id '{entry_id}' was not found.")


class DuplicateKegCatalogEntryError(Exception):
    def __init__(self, label: str, name: str) -> None:
        self.name = name
        super().__init__(f"A {label} named '{name}' already exists.")
