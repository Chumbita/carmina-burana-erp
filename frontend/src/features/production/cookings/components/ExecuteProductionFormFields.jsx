import { Controller } from "react-hook-form"

import { Field, FieldLabel } from "@/components/ui/Field"
import { Input } from "@/components/ui/Input"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/InputGroup"

/**
 * Campos del formulario de ejecución de producción (presentación pura).
 */
export function ExecuteProductionFormFields({
  control,
  errors,
  order,
  isLata,
  watchedExpirationDate,
  completedDateOnly,
  onProductionDateChange,
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div className="flex flex-col gap-1">
        <Controller
          name="produced_quantity"
          control={control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name} className="text-sm">
                Cant. Producida
              </FieldLabel>
              <InputGroup>
                <InputGroupInput {...field} id={field.name} type="number" step="any" className="text-sm" />
                <InputGroupAddon
                  align="inline-end"
                  className="pl-3 pr-3 text-sm text-neutral-500 font-normal border-l border-neutral-200"
                >
                  {order.base_uom_symbol || "U"}
                </InputGroupAddon>
              </InputGroup>
            </Field>
          )}
        />
        {errors.produced_quantity && (
          <span className="text-[10px] text-red-500">{errors.produced_quantity.message}</span>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <Controller
          name="lot_code"
          control={control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name} className="text-sm">
                Código de Lote
              </FieldLabel>
              <Input
                {...field}
                id={field.name}
                type="text"
                placeholder={isLata ? "Autogenerado (fecha)" : "Ej: IPA-2026-001"}
                className="h-9 text-sm"
              />
            </Field>
          )}
        />
        {errors.lot_code && (
          <span className="text-[10px] text-red-500">{errors.lot_code.message}</span>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <Field>
          <FieldLabel className="text-sm">Fecha programada</FieldLabel>
          <Input
            type="date"
            value={order.schedule_date ? order.schedule_date.split("T")[0] : ""}
            disabled
            className="h-9 text-sm bg-muted cursor-not-allowed"
          />
        </Field>
      </div>

      <div className="flex flex-col gap-1">
        <Controller
          name="production_date"
          control={control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name} className="text-sm">
                Fecha completada
              </FieldLabel>
              <Input
                {...field}
                id={field.name}
                type="datetime-local"
                className="h-9 text-sm"
                onChange={(event) => {
                  field.onChange(event)
                  onProductionDateChange?.(event.target.value)
                }}
              />
            </Field>
          )}
        />
        {errors.production_date && (
          <span className="text-[10px] text-red-500">{errors.production_date.message}</span>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <Controller
          name="expiration_date"
          control={control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name} className="text-sm">
                Fecha de Vencimiento
              </FieldLabel>
              <Input
                {...field}
                id={field.name}
                type="date"
                min={completedDateOnly || undefined}
                className={`h-9 text-sm ${
                  completedDateOnly && watchedExpirationDate === completedDateOnly
                    ? "bg-red-50"
                    : ""
                }`}
              />
            </Field>
          )}
        />
        {errors.expiration_date && (
          <span className="text-[10px] text-red-500">{errors.expiration_date.message}</span>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <Controller
          name="unit_cost"
          control={control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor={field.name} className="text-sm">
                Costo Unitario
              </FieldLabel>
              <InputGroup>
                <InputGroupAddon
                  align="inline-start"
                  className="pl-2.5 pr-1 text-sm text-neutral-500 font-normal"
                >
                  $
                </InputGroupAddon>
                <InputGroupInput
                  {...field}
                  id={field.name}
                  type="number"
                  step="any"
                  disabled
                  className="text-sm"
                />
                <InputGroupAddon
                  align="inline-end"
                  className="pl-3 pr-3 text-sm text-neutral-500 font-normal border-l border-neutral-200"
                >
                  $/{order.base_uom_symbol || "U"}
                </InputGroupAddon>
              </InputGroup>
            </Field>
          )}
        />
        {errors.unit_cost && (
          <span className="text-[10px] text-red-500">{errors.unit_cost.message}</span>
        )}
      </div>
    </div>
  )
}

export default ExecuteProductionFormFields
