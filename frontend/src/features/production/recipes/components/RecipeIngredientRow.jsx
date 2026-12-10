import { useMemo } from "react";
import { Controller, useWatch } from "react-hook-form";
import { Trash2 } from "lucide-react";

import { DecimalInput } from "@/components/shared/DecimalInput";
import { Button } from "@/components/ui/Button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupText,
} from "@/components/ui/InputGroup";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";
import { cn } from "@/lib/utils";

export function RecipeIngredientRow({
  index,
  number,
  control,
  items,
  selectedIngredientIds,
  onRemove,
  setValue,
  groupId,
  canRemove = true,
}) {
  const itemId = useWatch({
    control,
    name: `ingredients.${index}.ingredient_item_id`,
  });
  const quantity = useWatch({ control, name: `ingredients.${index}.quantity` });
  const selectedItem = items.find(
    (item) => Number(item.item_id) === Number(itemId),
  );
  const isQuantityInvalid =
    quantity == null || quantity === "" || Number(quantity) <= 0;

  const availableItems = useMemo(
    () =>
      items.filter(
        (item) =>
          !selectedIngredientIds.has(Number(item.item_id)) ||
          Number(item.item_id) === Number(itemId),
      ),
    [items, selectedIngredientIds, itemId],
  );
  return (
    <tr className="border-b border-border last:border-0 group">
      <td className="py-2.5 pr-3 align-top">
        <span className="hidden sm:inline-flex size-9 items-center justify-center rounded bg-muted text-xs font-medium text-muted-foreground">
          {number}
        </span>
        <span className="text-xs text-muted-foreground sm:hidden">
          {number}.
        </span>
      </td>
      <td className="py-2.5 pr-3 align-top">
        <span className="text-xs text-muted-foreground sm:hidden block mb-1">
          Insumo *
        </span>
        <Controller
          name={`ingredients.${index}.ingredient_item_id`}
          control={control}
          render={({ field, fieldState }) => (
            <div className="flex flex-col gap-1">
              <Select
                value={field.value ? String(field.value) : ""}
                onValueChange={(value) => {
                  const item = availableItems.find(
                    (candidate) => Number(candidate.item_id) === Number(value),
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
                  setValue(`ingredients.${index}.category_group`, groupId);
                }}
                disabled={availableItems.length === 0}
              >
                <SelectTrigger
                  aria-invalid={fieldState.invalid}
                  className="w-full"
                >
                  <SelectValue placeholder="Seleccionar insumo…" />
                </SelectTrigger>
                <SelectContent>
                  {availableItems.map((item) => (
                    <SelectItem key={item.item_id} value={String(item.item_id)}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldState.error?.message && (
                <span className="text-xs text-destructive">
                  {fieldState.error.message}
                </span>
              )}
            </div>
          )}
        />
      </td>
      <td className="py-2.5 pr-3 align-top">
        <Controller
          name={`ingredients.${index}.quantity`}
          control={control}
          render={({ field, fieldState }) => {
            const showQuantityError =
              (fieldState.isTouched || fieldState.isDirty) &&
              (fieldState.invalid || isQuantityInvalid);

            return (
              <div className="flex flex-col gap-1">
                <span
                  className={cn(
                    "text-xs sm:hidden block mb-1",
                    showQuantityError
                      ? "text-destructive"
                      : "text-muted-foreground",
                  )}
                >
                  Cantidad requerida *
                </span>
                <InputGroup>
                  <DecimalInput
                    {...field}
                    data-slot="input-group-control"
                    aria-invalid={showQuantityError ? "true" : undefined}
                    className={cn(
                      "flex-1 rounded-none border-0 bg-transparent shadow-none focus-visible:ring-0 dark:bg-transparent h-9 text-sm",
                      showQuantityError &&
                        "text-destructive border-destructive",
                    )}
                  />
                  <InputGroupAddon align="inline-end">
                    <InputGroupText>
                      {selectedItem?.uom_symbol ?? ""}
                    </InputGroupText>
                  </InputGroupAddon>
                </InputGroup>
                {showQuantityError && fieldState.error?.message && (
                  <span className="text-xs text-destructive">
                    {fieldState.error.message}
                  </span>
                )}
              </div>
            );
          }}
        />
      </td>
      <td className="py-2.5 align-top">
        <div className="flex items-center justify-center">
          <button
            type="button"
            disabled={!canRemove}
            onClick={() => onRemove(index)}
            className="rounded p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors cursor-pointer"
            aria-label={`Eliminar ingrediente ${number}`}
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </td>
    </tr>
  );
}
