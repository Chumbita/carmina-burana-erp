import { Controller } from "react-hook-form"
import { Plus, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/Button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card"
import { Field, FieldLabel } from "@/components/ui/Field"
import { Input } from "@/components/ui/Input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/InputGroup"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select"

import {
  getRecipeIngredientGroup,
  RECIPE_INGREDIENT_GROUPS,
} from "../dto/recipe.dto"

function FieldError({ children }) {
  if (!children) return null
  return <p className="text-xs text-destructive">{children}</p>
}

function normalizeDecimalInput(value) {
  const normalized = value.replace(/,/g, ".").replace(/[^\d.]/g, "")
  const decimalIndex = normalized.indexOf(".")
  if (decimalIndex === -1) return normalized

  const integer = normalized.slice(0, decimalIndex).replace(/\./g, "") || "0"
  const fraction = normalized.slice(decimalIndex + 1).replace(/\./g, "")
  return `${integer}.${fraction}`
}

function DecimalInputField({ control, name, id, label, unit, error }) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={id}>{label}</FieldLabel>
          <InputGroup>
            <InputGroupInput
              {...field}
              id={id}
              type="text"
              inputMode="decimal"
              aria-invalid={fieldState.invalid}
              value={field.value ?? ""}
              onChange={(event) =>
                field.onChange(normalizeDecimalInput(event.target.value))
              }
            />
            <InputGroupAddon align="inline-end">{unit}</InputGroupAddon>
          </InputGroup>
          <FieldError>{error ?? fieldState.error?.message}</FieldError>
        </Field>
      )}
    />
  )
}

export function RecipeCreateForm({
  formHook,
  options,
  onCancel,
  saving = false,
  submitLabel = "Crear receta",
}) {
  const {
    control,
    setValue,
    watch,
    formState: { errors, isDirty, isValid },
    ingredientFields,
    handleAddIngredient,
    handleRemoveIngredient,
    handleSubmit,
    error,
  } = formHook

  const ingredients = watch("ingredients") ?? []

  const ingredientRows = ingredientFields.map((line, index) => {
    const selectedItem = options.items.find(
      (item) => Number(item.item_id) === Number(ingredients[index]?.ingredient_item_id),
    )
    return {
      line,
      index,
      selectedItem,
      groupId:
        ingredients[index]?.category_group ??
        getRecipeIngredientGroup(selectedItem?.category),
    }
  })

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {error && (
        <div role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}
      {options.error && (
        <div role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          No se pudieron cargar las opciones del formulario.
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Datos generales</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <Controller
            name="beer_id"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="recipe-beer">Cerveza</FieldLabel>
                <Select
                  value={field.value ? String(field.value) : ""}
                  onValueChange={(value) => field.onChange(Number(value))}
                  disabled={options.loading}
                >
                  <SelectTrigger id="recipe-beer" aria-invalid={fieldState.invalid} className="w-full">
                    <SelectValue placeholder="Seleccionar cerveza" />
                  </SelectTrigger>
                  <SelectContent>
                    {options.beers.map((beer) => (
                      <SelectItem key={beer.id} value={String(beer.id)}>
                        {beer.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldError>{fieldState.error?.message}</FieldError>
              </Field>
            )}
          />
          <DecimalInputField
            control={control}
            name="reference_quantity"
            id="recipe-reference-quantity"
            label="Rendimiento teórico"
            unit="L"
            error={errors.reference_quantity?.message}
          />
          <DecimalInputField
            control={control}
            name="expected_quantity"
            id="recipe-expected-quantity"
            label="Rendimiento neto"
            unit="L"
            error={errors.expected_quantity?.message}
          />
        </CardContent>
      </Card>

      {RECIPE_INGREDIENT_GROUPS.map((group) => {
        const groupItems = options.items.filter(
          (item) => getRecipeIngredientGroup(item.category) === group.id,
        )
        const groupRows = ingredientRows.filter((row) => row.groupId === group.id)

        return (
          <Card key={group.id}>
            <CardHeader className="flex-row items-center justify-between gap-3">
              <CardTitle>{group.label}</CardTitle>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={options.loading || groupItems.length === 0}
                onClick={() => handleAddIngredient(group.id)}
              >
                <Plus data-icon="inline-start" /> Agregar insumo
              </Button>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <div className="hidden grid-cols-[4rem_minmax(12rem,2fr)_minmax(8rem,1fr)_2.5rem] gap-3 px-1 text-xs font-medium text-muted-foreground sm:grid">
                <span>Nro</span>
                <span>Insumo</span>
                <span>Cantidad</span>
                <span />
              </div>
              {groupRows.map(({ line, index, selectedItem }, groupIndex) => {
                const lineErrors = errors.ingredients?.[index]
                const unit = ingredients[index]?.uom_symbol || selectedItem?.uom_symbol || "—"

                return (
                  <div
                    key={line.id}
                    className="grid gap-3 rounded-md border p-3 sm:grid-cols-[4rem_minmax(12rem,2fr)_minmax(8rem,1fr)_2.5rem] sm:items-end"
                  >
                    <Field>
                      <FieldLabel htmlFor={`recipe-ingredient-number-${index}`}>Nro</FieldLabel>
                      <Input
                        id={`recipe-ingredient-number-${index}`}
                        value={groupIndex + 1}
                        readOnly
                        aria-label={`Número de ingrediente ${groupIndex + 1}`}
                      />
                    </Field>
                    <Controller
                      name={`ingredients.${index}.ingredient_item_id`}
                      control={control}
                      render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid}>
                          <FieldLabel htmlFor={`recipe-ingredient-${index}`}>Insumo</FieldLabel>
                          <Select
                            value={field.value ? String(field.value) : ""}
                            onValueChange={(value) => {
                              const item = options.items.find(
                                (candidate) => Number(candidate.item_id) === Number(value),
                              )
                              field.onChange(Number(value))
                              setValue(`ingredients.${index}.uom_id`, Number(item?.uom_id ?? 0), {
                                shouldDirty: true,
                                shouldValidate: true,
                              })
                              setValue(`ingredients.${index}.uom_symbol`, item?.uom_symbol ?? "", {
                                shouldDirty: true,
                              })
                              setValue(`ingredients.${index}.category_group`, group.id)
                            }}
                            disabled={options.loading}
                          >
                            <SelectTrigger id={`recipe-ingredient-${index}`} aria-invalid={fieldState.invalid} className="w-full">
                              <SelectValue placeholder="Seleccionar insumo" />
                            </SelectTrigger>
                            <SelectContent>
                              {groupItems
                                .filter((item) => !ingredients.some(
                                  (selected, selectedIndex) =>
                                    selectedIndex !== index &&
                                    Number(selected.ingredient_item_id) === Number(item.item_id),
                                ))
                                .map((item) => (
                                  <SelectItem key={item.item_id} value={String(item.item_id)}>
                                    {item.name}
                                  </SelectItem>
                                ))}
                            </SelectContent>
                          </Select>
                          <FieldError>{fieldState.error?.message}</FieldError>
                        </Field>
                      )}
                    />
                    <DecimalInputField
                      control={control}
                      name={`ingredients.${index}.quantity`}
                      id={`recipe-ingredient-quantity-${index}`}
                      label="Cantidad"
                      unit={unit}
                      error={lineErrors?.quantity?.message}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Quitar ingrediente ${groupIndex + 1}`}
                      disabled={ingredientFields.length <= 1}
                      onClick={() => handleRemoveIngredient(index)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                )
              })}
              {groupRows.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  {groupItems.length === 0
                    ? "No hay insumos disponibles en esta categoría."
                    : "No se agregaron insumos en esta categoría."}
                </p>
              )}
              {groupRows.map(({ index }) => (
                <FieldError key={`ingredient-error-${index}`}>
                  {errors.ingredients?.[index]?.uom_id?.message}
                </FieldError>
              ))}
            </CardContent>
          </Card>
        )
      })}

      <FieldError>{errors.ingredients?.message}</FieldError>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
          Cancelar
        </Button>
        <Button type="submit" disabled={!isDirty || !isValid || saving || options.loading}>
          {saving ? "Guardando…" : submitLabel}
        </Button>
      </div>
    </form>
  )
}
