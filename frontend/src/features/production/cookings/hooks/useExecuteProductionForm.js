import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import { useNotification } from "@/components/shared/notifications/useNotification"

import { completeProductionSchema } from "../schemas/production.schema"
import { buildExecutePayload, formatShortDate } from "../dto/production.dto"

/**
 * Formulario de ejecución/completado de una orden de producción.
 *
 * El modal monta una instancia nueva por orden/apertura, por lo que los
 * valores iniciales se derivan de `order` directamente en `defaultValues`.
 */
export function useExecuteProductionForm({ order, onExecute, onClose }) {
  const notify = useNotification()
  const schema = completeProductionSchema()

  const isLata = (order?.item_name || "").toLowerCase().includes("lata")
  const scheduledProductionDate = order?.schedule_date
    ? order.schedule_date.split("T")[0]
    : ""

  const {
    handleSubmit,
    control,
    setValue,
    reset,
    formState: { errors, isSubmitting, isDirty, isValid },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      produced_quantity: Number(order?.planned_quantity || 1),
      lot_code:
        isLata && scheduledProductionDate ? formatShortDate(scheduledProductionDate) : "",
      production_date: scheduledProductionDate,
      expiration_date: "",
      unit_cost: Number(order?.unit_cost ?? order?.estimated_unit_cost ?? 0),
    },
    mode: "onChange",
  })

  // En latas el código de lote es la fecha de producción (autogenerado).
  const watchedProductionDate = useWatch({ control, name: "production_date" })
  const watchedExpirationDate = useWatch({ control, name: "expiration_date" })
  const completedDateOnly = watchedProductionDate?.split("T")[0] || ""

  function handleProductionDateChange(value) {
    if (isLata && value) {
      setValue("lot_code", formatShortDate(value))
    }
  }

  const orderNumber = order?.row_number ?? order?.id

  async function handleCompleteSubmit(data) {
    const payload = buildExecutePayload(data, order)
    try {
      await onExecute(order, payload)
      notify.success(`¡Orden Nro ${orderNumber} completada con éxito!`)
      onClose()
      reset()
    } catch (err) {
      notify.error(err.response?.data?.detail?.message || "Error al completar la orden.")
    }
  }

  return {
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
    submitHandler: handleSubmit(handleCompleteSubmit),
  }
}

export default useExecuteProductionForm
