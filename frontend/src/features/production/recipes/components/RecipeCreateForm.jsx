import { Controller } from "react-hook-form";

import { Save } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Field, FieldLabel } from "@/components/ui/Field";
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
import { Spinner } from "@/components/ui/Spinner";

import {
  getRecipeIngredientGroup,
  RECIPE_INGREDIENT_GROUPS,
} from "../dto/recipe.dto";
import { RecipeIngredientsTable } from "./RecipeIngredientsTable";

function FieldError({ children }) {
  if (!children) return null;
  return <p className="text-xs text-destructive">{children}</p>;
}

function normalizeDecimalInput(value) {
  const normalized = value.replace(/,/g, ".").replace(/[^\d.]/g, "");
  const decimalIndex = normalized.indexOf(".");
  if (decimalIndex === -1) return normalized;

  const integer = normalized.slice(0, decimalIndex).replace(/\./g, "") || "0";
  const fraction = normalized.slice(decimalIndex + 1).replace(/\./g, "");
  return `${integer}.${fraction}`;
}

function normalizeIngredientValues(ingredients = []) {
  return ingredients.map((ingredient) => {
    const normalizeQuantity = (value) => {
      if (value == null || value === "") return "";
      const numericValue = Number(value);
      return Number.isNaN(numericValue) ? String(value) : numericValue;
    };

    return {
      ingredient_item_id: Number(ingredient.ingredient_item_id ?? 0),
      quantity: normalizeQuantity(ingredient.quantity),
      uom_id: Number(ingredient.uom_id ?? 0),
    };
  });
}

function areIngredientValuesEqual(current, initial) {
  return (
    JSON.stringify(normalizeIngredientValues(current)) ===
    JSON.stringify(normalizeIngredientValues(initial))
  );
}

function DecimalInputField({ control, name, id, label, unit, error }) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={id}>
            {label} <span className="text-destructive">*</span>
          </FieldLabel>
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
  );
}

export function RecipeCreateForm({
  formHook,
  options,
  onCancel,
  saving = false,
  submitLabel = "Crear receta",
  isEditing = false,
  initialIngredients,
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
  } = formHook;

  const ingredients = watch("ingredients") ?? [];
  const isFormDirty =
    isDirty ||
    (initialIngredients !== undefined &&
      !areIngredientValuesEqual(ingredients, initialIngredients));

  const selectedIngredientIds = new Set(
    ingredients
      .map((ingredient) => Number(ingredient.ingredient_item_id))
      .filter((itemId) => itemId > 0),
  );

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
          <CardTitle className="text-base uppercase font-bold">
            Datos Generales
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <Controller
            name="beer_id"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor="recipe-beer">
                  Cerveza <span className="text-destructive">*</span>
                </FieldLabel>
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
        );
        const groupRows = ingredientFields
          .map((line, index) => ({
            line,
            index,
            groupId:
              ingredients[index]?.category_group ??
              getRecipeIngredientGroup(
                options.items.find(
                  (item) =>
                    Number(item.item_id) ===
                    Number(ingredients[index]?.ingredient_item_id),
                )?.category,
              ),
          }))
          .filter((row) => row.groupId === group.id);

        return (
          <RecipeIngredientsTable
            key={group.id}
            group={group}
            groupItems={groupItems}
            groupRows={groupRows}
            control={control}
            selectedIngredientIds={selectedIngredientIds}
            onAddLine={handleAddIngredient}
            onRemoveLine={handleRemoveIngredient}
            setValue={setValue}
            optionsLoading={options.loading}
            canRemoveLine={!isEditing || ingredientFields.length > 1}
            emptyMessage={
              isEditing ? "Sin ingredientes en esta categoría." : undefined
            }
          />
        );
      })}

      <FieldError>{errors.ingredients?.message}</FieldError>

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
          disabled={!isFormDirty || !isValid || saving || options.loading}
        >
          {saving ? (
            <>
              <Spinner data-icon="inline-start" /> Guardando…
            </>
          ) : (
            <>
              <Save /> {submitLabel}
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
