import { Input } from "@/components/ui/Input"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/InputGroup"
import { Button } from "@/components/ui/Button"

import { StockInsufficientBanner } from "./StockInsufficientBanner"

/**
 * Edición de la planificación de una orden (cantidad y fecha programada).
 */
export function ProductionOrderPlanningSection({
  order,
  qtyValue,
  dateValue,
  missingIngredients,
  hasChanges,
  savingEdit,
  onQuantityChange,
  onDateChange,
  onDismissMissing,
  onSave,
}) {
  return (
    <section className="bg-card text-card-foreground rounded-lg border shadow-sm p-4 space-y-4">
      <h2 className="text-lg font-semibold">Editar planificación</h2>
      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1">
          <label htmlFor="planned-quantity" className="text-xs font-medium text-muted-foreground">
            Cantidad planificada
          </label>
          <InputGroup className="border-border hover:border-ring">
            <InputGroupInput
              id="planned-quantity"
              type="number"
              min="0"
              step="any"
              className="text-xs"
              value={qtyValue}
              onChange={(event) => onQuantityChange(event.target.value)}
            />
            <InputGroupAddon
              align="inline-end"
              className="pl-3 pr-3 text-xs text-muted-foreground font-medium border-l border-border"
            >
              {order?.base_uom_symbol}
            </InputGroupAddon>
          </InputGroup>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="schedule-date" className="text-xs font-medium text-muted-foreground">
            Fecha programada
          </label>
          <Input
            id="schedule-date"
            type="date"
            className="h-9 text-xs px-3"
            value={dateValue}
            onChange={(event) => onDateChange(event.target.value)}
          />
        </div>
      </div>

      <StockInsufficientBanner
        message={missingIngredients?.message}
        missing={missingIngredients?.missing}
        onDismiss={onDismissMissing}
      />

      <div className="flex justify-end">
        <Button
          size="sm"
          className="cursor-pointer"
          disabled={!hasChanges || savingEdit || missingIngredients}
          onClick={onSave}
        >
          Guardar cambios
        </Button>
      </div>
    </section>
  )
}

export default ProductionOrderPlanningSection
