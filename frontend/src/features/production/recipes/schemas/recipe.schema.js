import { z } from "zod";

const positiveId = z.coerce
  .number()
  .int()
  .positive("Selecciona una opción válida");
const positiveQuantity = z.coerce
  .number()
  .positive("Ingresa una cantidad mayor que cero");
const blankToUndefined = (value) =>
  value === "" || value == null ? undefined : value;
const optionalPositiveId = z.preprocess(
  (value) =>
    value === 0 || value === "0" ? undefined : blankToUndefined(value),
  positiveId.optional(),
);
const optionalPositiveQuantity = z.preprocess(
  blankToUndefined,
  positiveQuantity.optional(),
);

const recipeFields = {
  beer_id: positiveId,
  reference_quantity: positiveQuantity,
  expected_quantity: positiveQuantity,
  volume_uom_id: positiveId,
  measurements: z.array(
    z.object({
      name: z
        .string()
        .trim()
        .min(1, "Ingresa el nombre de la medición")
        .max(80),
      value: z.coerce.number(),
      unit: z.string().trim().min(1, "Ingresa la unidad").max(30),
    }),
  ),
};

const strictRecipeIngredientSchema = z.object({
  ingredient_item_id: positiveId,
  quantity: positiveQuantity,
  uom_id: positiveId,
  uom_symbol: z.string().optional(),
  category_group: z.string().optional(),
});

const optionalRecipeIngredientSchema = z
  .object({
    ingredient_item_id: optionalPositiveId,
    quantity: optionalPositiveQuantity,
    uom_id: optionalPositiveId,
    uom_symbol: z.string().optional(),
    category_group: z.string().optional(),
  })
  .superRefine((ingredient, context) => {
    const isEmpty =
      ingredient.ingredient_item_id == null &&
      ingredient.quantity == null &&
      ingredient.uom_id == null;
    if (isEmpty) return;

    if (ingredient.ingredient_item_id == null) {
      context.addIssue({
        code: "custom",
        path: ["ingredient_item_id"],
        message: "Selecciona un insumo",
      });
    }
    if (ingredient.quantity == null) {
      context.addIssue({
        code: "custom",
        path: ["quantity"],
        message: "Ingresa una cantidad mayor que cero",
      });
    }
    if (ingredient.ingredient_item_id != null && ingredient.uom_id == null) {
      context.addIssue({
        code: "custom",
        path: ["uom_id"],
        message: "No se encontró la unidad del insumo",
      });
    }
  });

export const recipeSchema = z.object({
  ...recipeFields,
  ingredients: z
    .array(strictRecipeIngredientSchema)
    .min(1, "Agrega al menos un ingrediente"),
});

export const recipeCreateSchema = z.object({
  ...recipeFields,
  ingredients: z
    .array(optionalRecipeIngredientSchema)
    .superRefine((ingredients, context) => {
      const hasCompleteIngredient = ingredients.some(
        (ingredient) =>
          ingredient.ingredient_item_id != null &&
          ingredient.quantity != null &&
          ingredient.uom_id != null,
      );
      if (!hasCompleteIngredient) {
        context.addIssue({
          code: "custom",
          message: "Agrega al menos un ingrediente",
        });
      }
    }),
});
