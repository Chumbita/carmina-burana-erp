import { z } from "zod"

const positiveId = z.coerce.number().int().positive("Selecciona una opción válida")
const positiveQuantity = z.coerce.number().positive("Ingresa una cantidad mayor que cero")

export const recipeSchema = z.object({
  beer_id: positiveId,
  reference_quantity: positiveQuantity,
  expected_quantity: positiveQuantity,
  volume_uom_id: positiveId,
  ingredients: z.array(
    z.object({
      ingredient_item_id: positiveId,
      quantity: positiveQuantity,
      uom_id: positiveId,
      uom_symbol: z.string().optional(),
      category_group: z.string().optional(),
    })
  ).min(1, "Agrega al menos un ingrediente"),
  measurements: z.array(
    z.object({
      name: z.string().trim().min(1, "Ingresa el nombre de la medición").max(80),
      value: z.coerce.number(),
      unit: z.string().trim().min(1, "Ingresa la unidad").max(30),
    })
  ),
})
