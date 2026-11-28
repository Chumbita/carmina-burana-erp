import { Controller } from "react-hook-form"

import { Input } from "@/components/ui/Input"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/InputGroup"
import { Textarea } from "@/components/ui/TextArea"

/**
 * Bloque "Planificación": cantidad a producir, fecha programada y notas.
 */
export function ProductionPlanningFields({
  control,
  errors,
  hasValidRecipe,
  selectedBom,
  onQuantityChange,
}) {
  return (
    <div className="space-y-3 border border-neutral-200 rounded-lg p-3.5 bg-white shadow-sm flex-1 flex flex-col justify-between dark:border-border dark:bg-card">
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
          Planificación
        </h3>
        <div className="grid grid-cols-2 gap-3 mt-1">
          <Controller
            name="planned_quantity"
            control={control}
            render={({ field, fieldState }) => (
              <div data-invalid={fieldState.invalid} className="flex flex-col gap-1">
                <label
                  className={`text-xs font-medium ${
                    fieldState.invalid
                      ? "text-red-500"
                      : "text-neutral-600 dark:text-muted-foreground"
                  }`}
                >
                  Cant. a producir
                </label>
                <InputGroup
                  className={`${
                    hasValidRecipe
                      ? "border-neutral-300 hover:border-neutral-400 dark:border-border dark:hover:border-muted-foreground"
                      : "border-neutral-200 bg-neutral-50 cursor-not-allowed dark:border-border"
                  }`}
                >
                  <InputGroupInput
                    {...field}
                    type="number"
                    min="0"
                    step="any"
                    className="text-xs"
                    disabled={!hasValidRecipe}
                    onChange={(event) => {
                      const value = event.target.value
                      if (onQuantityChange) onQuantityChange()
                      if (value === "") {
                        field.onChange("")
                      } else {
                        const num = Number(value)
                        if (!isNaN(num) && num >= 0) {
                          field.onChange(num)
                        }
                      }
                    }}
                  />
                  {selectedBom?.uom && hasValidRecipe && (
                    <InputGroupAddon
                      align="inline-end"
                      className="pl-3 pr-3 text-xs text-neutral-400 font-medium border-l border-neutral-200 dark:border-border"
                    >
                      {selectedBom.uom}
                    </InputGroupAddon>
                  )}
                </InputGroup>
              </div>
            )}
          />
          <Controller
            name="schedule_date"
            control={control}
            render={({ field, fieldState }) => (
              <div data-invalid={fieldState.invalid} className="flex flex-col gap-1">
                <label
                  className={`text-xs font-medium ${
                    fieldState.invalid
                      ? "text-red-500"
                      : "text-neutral-600 dark:text-muted-foreground"
                  }`}
                >
                  Fecha programada
                </label>
                <Input
                  {...field}
                  type="date"
                  className={`h-9 text-xs px-3 ${
                    errors.schedule_date ? "focus-visible:ring-red-500" : ""
                  }`}
                  aria-invalid={fieldState.invalid}
                  disabled={!hasValidRecipe}
                />

                {errors.schedule_date && (
                  <p className="text-[10px] text-red-500 font-medium mt-0.5 animate-fadeIn">
                    {errors.schedule_date.message}
                  </p>
                )}
              </div>
            )}
          />
        </div>
      </div>

      <div className="mt-2">
        <Controller
          name="description"
          control={control}
          render={({ field }) => (
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-neutral-600 dark:text-muted-foreground">
                Notas de producción
              </label>
              <Textarea
                {...field}
                className="min-h-[50px] text-xs py-1.5 px-3 leading-normal resize-none"
                disabled={!hasValidRecipe}
              />
            </div>
          )}
        />
      </div>
    </div>
  )
}

export default ProductionPlanningFields
