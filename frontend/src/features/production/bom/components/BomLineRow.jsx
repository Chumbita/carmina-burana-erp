import { useMemo } from "react"
import { Controller, useWatch } from "react-hook-form"
import { Trash2 } from "lucide-react"

import { cn } from "@/lib/utils"
import { DecimalInput } from "@/components/shared/DecimalInput"
import { InputGroup, InputGroupAddon, InputGroupText } from "@/components/ui/InputGroup"

import { ItemCombobox } from "./ItemCombobox"

/**
 * Fila de componente del formulario de fórmula.
 * Presentación pura: el estado vive en react-hook-form (control).
 */
export function BomLineRow({ index, control, items, selectedComponentIds, onRemove, setValue }) {
  const componentItem = useWatch({ control, name: `lines.${index}.component_item_id` })
  const quantity = useWatch({ control, name: `lines.${index}.quantity` })
  const selectedItem = items.find((item) => item.item_id === componentItem)
  const isQtyInvalid = quantity == null || quantity === "" || quantity <= 0

  const availableItems = useMemo(
    () =>
      items.filter(
        (item) => !selectedComponentIds.has(item.item_id) || item.item_id === componentItem,
      ),
    [items, selectedComponentIds, componentItem],
  )

  return (
    <tr className="border-b border-border last:border-0 group">
      {/* Nro */}
      <td className="py-2.5 pr-3 align-top">
        <span className="hidden sm:inline-flex size-9 items-center justify-center rounded bg-muted text-xs font-medium text-muted-foreground">
          {index + 1}
        </span>
        <span className="text-xs text-muted-foreground sm:hidden">{index + 1}.</span>
      </td>

      {/* Componente */}
      <td className="py-2.5 pr-3 align-top">
        <span className="text-xs text-muted-foreground sm:hidden block mb-1">Componente *</span>
        <Controller
          name={`lines.${index}.component_item_id`}
          control={control}
          render={({ field: itemField, fieldState }) => (
            <ItemCombobox
              value={itemField.value}
              onChange={(id) => itemField.onChange(id)}
              onSelect={(item) => {
                setValue(`lines.${index}.uom`, item.uom_id, { shouldValidate: true })
              }}
              items={availableItems}
              placeholder="Seleccionar…"
              invalid={fieldState.invalid}
            />
          )}
        />
      </td>

      {/* Cantidad + Unidad */}
      <td className="py-2.5 pr-3 align-top">
        <span
          className={cn(
            "text-xs sm:hidden block mb-1",
            isQtyInvalid ? "text-destructive" : "text-muted-foreground",
          )}
        >
          Cantidad *
        </span>
        <Controller
          name={`lines.${index}.quantity`}
          control={control}
          render={({ field: qtyField, fieldState }) => (
            <InputGroup>
              <DecimalInput
                {...qtyField}
                data-slot="input-group-control"
                aria-invalid={fieldState.invalid || isQtyInvalid ? "true" : undefined}
                className={cn(
                  "flex-1 rounded-none border-0 bg-transparent shadow-none focus-visible:ring-0 dark:bg-transparent h-9 text-sm",
                  (fieldState.invalid || isQtyInvalid) &&
                    "text-destructive ring-destructive/20 ring-1 border-destructive",
                )}
              />
              <InputGroupAddon align="inline-end">
                <InputGroupText>{selectedItem?.uom_symbol ?? ""}</InputGroupText>
              </InputGroupAddon>
            </InputGroup>
          )}
        />
      </td>

      {/* Eliminar */}
      <td className="py-2.5 align-top">
        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={() => onRemove(index)}
            className="rounded p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors cursor-pointer"
            aria-label="Eliminar componente"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </td>
    </tr>
  )
}

export default BomLineRow
