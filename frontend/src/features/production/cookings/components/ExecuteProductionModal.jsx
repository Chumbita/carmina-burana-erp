import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog"
import { Button } from "@/components/ui/Button"

import { useExecuteProductionForm } from "../hooks/useExecuteProductionForm"
import { ExecuteProductionFormFields } from "./ExecuteProductionFormFields"

/**
 * Cuerpo del modal de ejecución: dueño del estado del formulario. Vive dentro
 * del `DialogContent` y se re-monta por orden, inicializando los valores desde
 * `order` sin efectos de sincronización.
 */
function ExecuteProductionDialogBody({ order, onExecute, onClose }) {
  const {
    control,
    errors,
    isSubmitting,
    isDirty,
    isValid,
    isLata,
    watchedExpirationDate,
    completedDateOnly,
    orderNumber,
    handleProductionDateChange,
    submitHandler,
  } = useExecuteProductionForm({ order, onExecute, onClose })

  return (
    <>
      <DialogHeader className="space-y-1">
        <DialogTitle>Ejecutar Producción</DialogTitle>
        <DialogDescription>
          Orden Nro {orderNumber}: <span className="font-semibold">{order.item_name}</span>
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={submitHandler} className="space-y-4">
        <ExecuteProductionFormFields
          control={control}
          errors={errors}
          order={order}
          isLata={isLata}
          watchedExpirationDate={watchedExpirationDate}
          completedDateOnly={completedDateOnly}
          onProductionDateChange={handleProductionDateChange}
        />

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button
            type="submit"
            size="sm"
            className="bg-emerald-600 hover:bg-emerald-700 text-white"
            disabled={!isDirty || !isValid || isSubmitting}
          >
            {isSubmitting ? "Ejecutando..." : "Ejecutar Producción"}
          </Button>
        </div>
      </form>
    </>
  )
}

/**
 * Modal para ejecutar una orden de producción en estado PLANNED.
 * El estado del formulario vive en `useExecuteProductionForm`; los campos
 * son presentación pura en `ExecuteProductionFormFields`.
 *
 * props:
 *  - open: bool
 *  - order: orden a ejecutar (id, item_name, planned_quantity, schedule_date,
 *    base_uom_symbol y unit_cost | estimated_unit_cost para precostear)
 *  - onExecute: async (order, payload) => void
 *  - onClose: () => void
 */
export function ExecuteProductionModal({ open, order, onExecute, onClose }) {
  if (!order) return null

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DialogContent className="sm:!max-w-md">
        <ExecuteProductionDialogBody
          key={order.id}
          order={order}
          onExecute={onExecute}
          onClose={onClose}
        />
      </DialogContent>
    </Dialog>
  )
}

export default ExecuteProductionModal
