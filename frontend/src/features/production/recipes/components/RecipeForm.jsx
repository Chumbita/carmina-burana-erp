import { Controller } from "react-hook-form";
import { Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Field, FieldLabel } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/InputGroup";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";

function FieldError({ children }) {
  if (!children) return null;
  return <p className="text-xs text-destructive">{children}</p>;
}

export function RecipeForm({
  formHook,
  options,
  onCancel,
  saving = false,
  submitLabel = "Guardar receta",
  isEditing = false,
}) {
  const {
    control,
    register,
    setValue,
    watch,
    formState: { errors, isDirty, isValid },
    ingredientFields,
    measurementFields,
    handleAddIngredient,
    handleRemoveIngredient,
    handleAddMeasurement,
    handleRemoveMeasurement,
    handleSubmit,
    error,
  } = formHook;

  const ingredients = watch("ingredients") ?? [];

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {error && (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}
      {options.error && (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
        >
          No se pudieron cargar las opciones del formulario.
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Datos generales</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <Controller
            name="beer_id"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="recipe-beer">Cerveza</FieldLabel>
                <Select
                  value={field.value ? String(field.value) : ""}
                  onValueChange={(value) => field.onChange(Number(value))}
                  disabled={options.loading || isEditing}
                >
                  <SelectTrigger
                    id="recipe-beer"
                    aria-invalid={fieldState.invalid}
                    className="w-full"
                  >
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
          <input type="hidden" {...register("volume_uom_id")} />
          <Field>
            <FieldLabel htmlFor="recipe-reference-quantity">
              Rendimiento Teórico
            </FieldLabel>
            <InputGroup>
              <InputGroupInput
                id="recipe-reference-quantity"
                type="number"
                min="0"
                step="any"
                aria-invalid={Boolean(errors.reference_quantity)}
                {...register("reference_quantity")}
              />
              <InputGroupAddon align="inline-end">L</InputGroupAddon>
            </InputGroup>
            <FieldError>{errors.reference_quantity?.message}</FieldError>
          </Field>
          <Field>
            <FieldLabel htmlFor="recipe-expected-quantity">
              Rendimiento Neto
            </FieldLabel>
            <InputGroup>
              <InputGroupInput
                id="recipe-expected-quantity"
                type="number"
                min="0"
                step="any"
                aria-invalid={Boolean(errors.expected_quantity)}
                {...register("expected_quantity")}
              />
              <InputGroupAddon align="inline-end">L</InputGroupAddon>
            </InputGroup>
            <FieldError>{errors.expected_quantity?.message}</FieldError>
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Ingredientes</CardTitle>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleAddIngredient}
          >
            <Plus data-icon="inline-start" /> Agregar ingrediente
          </Button>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {ingredientFields.map((line, index) => {
            const selectedItem = options.items.find(
              (item) =>
                Number(item.item_id) ===
                Number(ingredients[index]?.ingredient_item_id),
            );
            const lineErrors = errors.ingredients?.[index];
            return (
              <div
                key={line.id}
                className="grid gap-3 rounded-md border p-4 sm:grid-cols-[minmax(12rem,2fr)_minmax(8rem,1fr)_8rem_auto] sm:items-end"
              >
                <Controller
                  name={`ingredients.${index}.ingredient_item_id`}
                  control={control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={`recipe-ingredient-${index}`}>
                        Insumo
                      </FieldLabel>
                      <Select
                        value={field.value ? String(field.value) : ""}
                        onValueChange={(value) => {
                          const item = options.items.find(
                            (candidate) =>
                              Number(candidate.item_id) === Number(value),
                          );
                          field.onChange(Number(value));
                          setValue(
                            `ingredients.${index}.uom_id`,
                            Number(item?.uom_id ?? 0),
                            {
                              shouldDirty: true,
                              shouldValidate: true,
                            },
                          );
                          setValue(
                            `ingredients.${index}.uom_symbol`,
                            item?.uom_symbol ?? "",
                            {
                              shouldDirty: true,
                            },
                          );
                        }}
                        disabled={options.loading}
                      >
                        <SelectTrigger
                          id={`recipe-ingredient-${index}`}
                          aria-invalid={fieldState.invalid}
                          className="w-full"
                        >
                          <SelectValue placeholder="Seleccionar insumo" />
                        </SelectTrigger>
                        <SelectContent>
                          {options.items
                            .filter(
                              (item) =>
                                !ingredients.some(
                                  (selected, selectedIndex) =>
                                    selectedIndex !== index &&
                                    Number(selected.ingredient_item_id) ===
                                      Number(item.item_id),
                                ),
                            )
                            .map((item) => (
                              <SelectItem
                                key={item.item_id}
                                value={String(item.item_id)}
                              >
                                {item.name}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                      <FieldError>{fieldState.error?.message}</FieldError>
                    </Field>
                  )}
                />
                <Field>
                  <FieldLabel htmlFor={`recipe-ingredient-quantity-${index}`}>
                    Cantidad
                  </FieldLabel>
                  <Input
                    id={`recipe-ingredient-quantity-${index}`}
                    type="number"
                    min="0"
                    step="any"
                    aria-invalid={Boolean(lineErrors?.quantity)}
                    {...register(`ingredients.${index}.quantity`)}
                  />
                  <FieldError>{lineErrors?.quantity?.message}</FieldError>
                </Field>
                <Field>
                  <FieldLabel>Unidad</FieldLabel>
                  <div className="flex h-9 items-center rounded-md border px-3 text-sm text-muted-foreground">
                    {ingredients[index]?.uom_symbol ||
                      selectedItem?.uom_symbol ||
                      "Selecciona un insumo"}
                  </div>
                  <FieldError>{lineErrors?.uom_id?.message}</FieldError>
                </Field>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Quitar ingrediente"
                  disabled={ingredientFields.length <= 1}
                  onClick={() => handleRemoveIngredient(index)}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            );
          })}
          <FieldError>{errors.ingredients?.message}</FieldError>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle>Mediciones</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              Opcionales, por ejemplo ABV o IBU.
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleAddMeasurement}
          >
            <Plus data-icon="inline-start" /> Agregar medición
          </Button>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {measurementFields.map((measurement, index) => (
            <div
              key={measurement.id}
              className="grid gap-3 rounded-md border p-4 sm:grid-cols-[2fr_1fr_1fr_auto] sm:items-end"
            >
              <Field>
                <FieldLabel htmlFor={`recipe-measurement-name-${index}`}>
                  Medición
                </FieldLabel>
                <Input
                  id={`recipe-measurement-name-${index}`}
                  aria-invalid={Boolean(errors.measurements?.[index]?.name)}
                  {...register(`measurements.${index}.name`)}
                />
                <FieldError>
                  {errors.measurements?.[index]?.name?.message}
                </FieldError>
              </Field>
              <Field>
                <FieldLabel htmlFor={`recipe-measurement-value-${index}`}>
                  Valor
                </FieldLabel>
                <Input
                  id={`recipe-measurement-value-${index}`}
                  type="number"
                  step="any"
                  aria-invalid={Boolean(errors.measurements?.[index]?.value)}
                  {...register(`measurements.${index}.value`)}
                />
                <FieldError>
                  {errors.measurements?.[index]?.value?.message}
                </FieldError>
              </Field>
              <Field>
                <FieldLabel htmlFor={`recipe-measurement-unit-${index}`}>
                  Unidad
                </FieldLabel>
                <Input
                  id={`recipe-measurement-unit-${index}`}
                  aria-invalid={Boolean(errors.measurements?.[index]?.unit)}
                  {...register(`measurements.${index}.unit`)}
                />
                <FieldError>
                  {errors.measurements?.[index]?.unit?.message}
                </FieldError>
              </Field>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Quitar medición"
                onClick={() => handleRemoveMeasurement(index)}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          ))}
          {measurementFields.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No se agregaron mediciones.
            </p>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={saving}
        >
          Cancelar
        </Button>
        <Button
          type="submit"
          disabled={!isDirty || !isValid || saving || options.loading}
        >
          {saving ? "Guardando…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}
