export const DEFAULT_RECIPE_INGREDIENT = {
  ingredient_item_id: 0,
  quantity: "",
  uom_id: 0,
  uom_symbol: "",
};

export const DEFAULT_RECIPE_MEASUREMENT = {
  name: "",
  value: "",
  unit: "",
};

export const RECIPE_INGREDIENT_GROUPS = [
  { id: "maltas", label: "Maltas", categories: ["Malta", "Maltas"] },
  { id: "lupulos", label: "Lúpulos", categories: ["Lúpulo", "Lúpulos"] },
  {
    id: "levaduras",
    label: "Levaduras",
    categories: ["Levadura", "Levaduras"],
  },
  { id: "conservantes", label: "Conservantes", categories: ["Conservantes"] },
  { id: "sabores", label: "Sabores", categories: ["Sabores"] },
  { id: "otros", label: "Otros", categories: [] },
];

export function getRecipeIngredientGroup(category) {
  return (
    RECIPE_INGREDIENT_GROUPS.find((group) =>
      group.categories.includes(category),
    )?.id ?? "otros"
  );
}

export function toRecipeFormValues(recipe) {
  return {
    beer_id: recipe.beer_id,
    reference_quantity: Number(recipe.reference_quantity),
    expected_quantity: Number(recipe.expected_quantity),
    volume_uom_id: recipe.volume_uom_id,
    ingredients: (recipe.ingredients ?? []).map((line) => ({
      ingredient_item_id: line.ingredient_item_id,
      quantity: Number(line.quantity),
      uom_id: line.uom_id,
      uom_symbol: line.uom_symbol ?? "",
    })),
    measurements: (recipe.measurements ?? []).map((measurement) => ({
      name: measurement.name,
      value: Number(measurement.value),
      unit: measurement.unit,
    })),
  };
}

export function createRecipeFormDefaults() {
  return {
    beer_id: 0,
    reference_quantity: "",
    expected_quantity: "",
    volume_uom_id: 0,
    ingredients: RECIPE_INGREDIENT_GROUPS.map((group) => ({
      ...DEFAULT_RECIPE_INGREDIENT,
      category_group: group.id,
    })),
    measurements: [],
  };
}

export function buildRecipePayload(data) {
  return {
    beer_id: Number(data.beer_id),
    reference_quantity: Number(data.reference_quantity),
    expected_quantity: Number(data.expected_quantity),
    volume_uom_id: Number(data.volume_uom_id),
    ingredients: data.ingredients
      .filter(
        (line) =>
          line.ingredient_item_id != null &&
          line.quantity != null &&
          line.uom_id != null,
      )
      .map((line) => ({
        ingredient_item_id: Number(line.ingredient_item_id),
        quantity: Number(line.quantity),
        uom_id: Number(line.uom_id),
      })),
    measurements: (data.measurements ?? []).map((measurement) => ({
      name: measurement.name.trim(),
      value: Number(measurement.value),
      unit: measurement.unit.trim(),
    })),
  };
}

export function getRecipeStatusLabel(isActive) {
  return isActive ? "Activa" : "Descontinuada";
}

export function formatRecipeDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("es-AR");
}

export function formatRecipeListDate(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(value));
}

export function extractRecipeErrorMessage(
  error,
  fallback = "No se pudo guardar la receta",
) {
  return error?.response?.data?.detail || error?.message || fallback;
}
