import { Controller } from "react-hook-form"

import { Card } from "@/components/ui/Card"
import { DecimalInput } from "@/components/shared/DecimalInput"
import { Field, FieldLabel } from "@/components/ui/Field"
import { Input } from "@/components/ui/Input"
import { InputGroup, InputGroupAddon, InputGroupText } from "@/components/ui/InputGroup"

import { ItemCombobox } from "./ItemCombobox"

/**
 * Presentación pura del bloque "Datos generales" del formulario de fórmula.
 */
export function BomFormGeneralFields({
  control,
  manufacturableItems,
  manufacturableLoading,
  parentItemSelected,
  setValue,
}) {
  return (
    <Card className="py-0">
      <div className="p-6 flex flex-col gap-4">
        <div>
          <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
            Datos generales de la fórmula
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">
            Complete las especificaciones básicas del producto final que se va a fabricar y
            determine la fecha de inicio de validez de esta versión.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-[3fr_2fr] gap-3">
          <Controller
            name="parent_item_id"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={field.name} className="text-sm">
                  Producto final<span className="text-destructive">*</span>
                </FieldLabel>
                <ItemCombobox
                  value={field.value}
                  onChange={(id) => field.onChange(id)}
                  onSelect={(item) => setValue("uom_id", item.uom_id, { shouldValidate: true })}
                  items={manufacturableItems}
                  itemIdKey="id"
                  placeholder={
                    manufacturableLoading ? "Cargando elementos…" : "Seleccionar producto…"
                  }
                  invalid={fieldState.invalid}
                />
              </Field>
            )}
          />

          <Controller
            name="quantity"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={field.name} className="text-sm">
                  Cantidad base <span className="text-destructive">*</span>
                </FieldLabel>
                <InputGroup>
                  <DecimalInput
                    {...field}
                    id={field.name}
                    data-slot="input-group-control"
                    className="flex-1 rounded-none border-0 bg-transparent shadow-none focus-visible:ring-0 dark:bg-transparent h-9 text-sm"
                    aria-invalid={fieldState.invalid}
                  />
                  <InputGroupAddon align="inline-end">
                    <InputGroupText>{parentItemSelected?.uom_symbol ?? ""}</InputGroupText>
                  </InputGroupAddon>
                </InputGroup>
              </Field>
            )}
          />

          <Controller
            name="valid_from"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={field.name} className="text-sm">
                  Fórmula vigente desde
                </FieldLabel>
                <Input
                  {...field}
                  id={field.name}
                  type="datetime-local"
                  className="h-9 text-sm"
                  aria-invalid={fieldState.invalid}
                />
              </Field>
            )}
          />
        </div>
      </div>
    </Card>
  )
}

export default BomFormGeneralFields
