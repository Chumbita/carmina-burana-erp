import { Controller } from "react-hook-form"

import { DecimalInput } from "@/components/shared/DecimalInput"
import { InputGroup, InputGroupAddon, InputGroupText } from "@/components/ui/InputGroup"
import { cn } from "@/lib/utils"
import { formatDecimal } from "@/lib/utils/formatters"

/**
 * Bloque "Rendimiento base": lectura y edición comparten la misma jerarquía
 * para que la transición entre modos sea imperceptible.
 */
export function BomDetailPerformanceField({ bom, editMode, control }) {
  return (
    <div className="pb-5 border-b">
      <p className="text-xs font-medium tracking-wide uppercase text-muted-foreground">
        Rendimiento base
      </p>
      <div className="mt-2 flex items-baseline gap-2">
        {editMode ? (
          <Controller
            name="quantity"
            control={control}
            render={({ field, fieldState }) => (
              <div className="flex flex-col gap-1">
                <InputGroup className={cn("w-44 h-9", fieldState.invalid && "border-destructive")}>
                  <DecimalInput
                    {...field}
                    id="quantity"
                    data-slot="input-group-control"
                    aria-invalid={fieldState.invalid ? "true" : undefined}
                    className="flex-1 rounded-none border-0 bg-transparent shadow-none focus-visible:ring-0 h-9 text-2xl font-semibold tracking-tight tabular-nums"
                  />
                  <InputGroupAddon align="inline-end">
                    <InputGroupText className="text-sm">{bom?.bom_uom_symbol ?? ""}</InputGroupText>
                  </InputGroupAddon>
                </InputGroup>
                {fieldState.invalid && (
                  <p className="text-xs text-destructive">{fieldState.error?.message}</p>
                )}
              </div>
            )}
          />
        ) : (
          <>
            <span className="text-2xl font-semibold tracking-tight tabular-nums">
              {formatDecimal(bom?.quantity)}
            </span>
            <span className="text-sm text-muted-foreground">{bom?.bom_uom_symbol}</span>
          </>
        )}
      </div>
    </div>
  )
}

export default BomDetailPerformanceField
