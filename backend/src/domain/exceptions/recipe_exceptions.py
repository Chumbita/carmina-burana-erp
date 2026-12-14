class RecipeNotFoundException(Exception):
    def __init__(self, recipe_id: int) -> None:
        self.recipe_id = recipe_id
        super().__init__(f"Recipe version {recipe_id} not found")


class BeerNotFoundException(Exception):
    def __init__(self, beer_id: int) -> None:
        self.beer_id = beer_id
        super().__init__(f"Beer {beer_id} not found")


class RecipeVersionConflictException(Exception):
    def __init__(self, beer_id: int) -> None:
        self.beer_id = beer_id
        super().__init__(f"Recipe version for beer {beer_id} changed concurrently")


class RecipeVersionNotActiveException(Exception):
    def __init__(self, recipe_id: int) -> None:
        self.recipe_id = recipe_id
        super().__init__(f"Recipe version {recipe_id} is not active")


class RecipeVersionReferencedException(Exception):
    def __init__(self, recipe_id: int) -> None:
        self.recipe_id = recipe_id
        super().__init__(f"Recipe version {recipe_id} is referenced by production orders or lots")


class RecipeUomMismatchException(Exception):
    def __init__(self, message: str) -> None:
        super().__init__(message)
