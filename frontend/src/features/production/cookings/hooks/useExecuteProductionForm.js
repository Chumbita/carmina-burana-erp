import { useEffect } from "react"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import { useNotification } from "@/components/shared/notifications/useNotification"

import { completeProductionSchema } from "../schemas/production.schema"
import { buildExecutePayload, formatShortDate } from "../dto/production.dto"

/**
 * Formulario de ejecución/completado de una orden de producción.
 */
export function useExecuteProductionForm({ open, order, onExecute, onClose }) {
  const notify = useNotification()
  const schema = completeProductionSchema()

  const {
    handleSubmit,
    control,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      produced_quantity: 1,
      lot_code: "",
      production_date: "",
      expiration_date: "",
      unit_cost: "",
    },
    mode: "onChange",
  })

  // Sincroniza los datos de la orden con el formulario de Zod
  useEffect(() => {
    if (open && order) {
      setValue("produced_quantity", Number(order.planned_quantity || 1))

      const productionDate = order.schedule_date ? order.schedule_date.split("T")[0] : ""

      setValue("production_date", productionDate)
      setValue("lot_code", "")
      setValue("expiration_date", "")
      setValue("unit_cost", Number(order.unit_cost ?? order.estimated_unit_cost ?? 0))
    }
  }, [open, order, setValue])

  // En latas el código de lote es la fecha de producción (autogenerado)
  const isLata = (order?.item_name || "").toLowerCase().includes("lata")
  const watchedProductionDate = useWatch({ control, name: "production_date" })
  const watchedExpirationDate = useWatch({ control, name: "expiration_date" })
  const completedDateOnly = watchedProductionDate?.split("T")[0] || ""

  useEffect(() => {
    if (isLata && watchedProductionDate) {
      setValue("lot_code", formatShortDate(watchedProductionDate))
    }
  }, [isLata, watchedProductionDate, setValue])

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
    isLata,
    watchedExpirationDate,
    completedDateOnly,
    orderNumber,
    submitHandler: handleSubmit(handleCompleteSubmit),
  }
}

export default useExecuteProductionForm
