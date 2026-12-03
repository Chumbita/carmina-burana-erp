import { useMemo } from "react"
import { Controller, useWatch } from "react-hook-form"
import { Trash2 } from "lucide-react"

import { Button } from "@/components/ui/Button"
import { DecimalInput } from "@/components/shared/DecimalInput"
import { InputGroup, InputGroupAddon, InputGroupText } from "@/components/ui/InputGroup"

import { ItemCombobox } from "./ItemCombobox"

/**
 * Fila editable de componente en el detalle de fórmula.
 */
export function BomEditableLineRow({
  index,
  control,
  items,
  selectedComponentIds,
  isNew,
  onRemove,
  setValue,
}) {
  const componentItemId = useWatch({
    control,
    name: `lines.${index}.component_item_id`,
  })
  const quantity = useWatch({ control, name: `lines.${index}.quantity` })
  const selectedItem = items.find((i) => i.item_id === componentItemId)
  const isQtyInvalid = quantity == null || quantity === "" || quantity <= 0

  const availableItems = useMemo(
    () =>
      items.filter(
        (item) => !selectedComponentIds.has(item.item_id) || item.item_id === componentItemId,
      ),
    [items, selectedComponentIds, componentItemId],
  )

  return (
    <tr className="border-b last:border-0 hover:bg-muted/40">
      <td className="py-2 pr-3 text-xs tabular-nums text-muted-foreground w-12 text-center">
        {index + 1}
      </td>
      <td className="py-2 pr-3">
        {isNew ? (
          <Controller
            name={`lines.${index}.component_item_id`}
            control={control}
            render={({ field: itemField, fieldState }) => (
              <div className="space-y-1">
                <ItemCombobox
                  variant="compact"
                  value={itemField.value}
                  onChange={(id) => itemField.onChange(id)}
                  onSelect={(item) =>
                    setValue(`lines.${index}.uom`, item.uom_id, {
                      shouldValidate: true,
                    })
                  }
                  items={availableItems}
                  placeholder="Seleccionar insumo…"
                  invalid={fieldState.invalid}
                />
              </div>
            )}
          />
        ) : (
          <span className="text-sm">{selectedItem?.name ?? "Sin seleccionar"}</span>
        )}
      </td>
      <td className="py-2 pr-2 w-36">
        <Controller
          name={`lines.${index}.quantity`}
          control={control}
          render={({ field: qtyField }) => (
            <InputGroup className="h-8">
              <DecimalInput
                {...qtyField}
                data-slot="input-group-control"
                aria-invalid={isQtyInvalid ? "true" : undefined}
                className="flex-1 rounded-none border-0 bg-transparent shadow-none focus-visible:ring-0 h-8 text-sm tabular-nums"
              />
              <InputGroupAddon align="inline-end">
                <InputGroupText className="text-xs">{selectedItem?.uom_symbol ?? "—"}</InputGroupText>
              </InputGroupAddon>
            </InputGroup>
          )}
        />
      </td>
      <td className="py-2 w-9">
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={() => onRemove(index)}
          className="text-muted-foreground hover:text-destructive"
          aria-label="Eliminar componente"
        >
          <Trash2 className="size-4" />
        </Button>
      </td>
    </tr>
  )
}

export default BomEditableLineRow
