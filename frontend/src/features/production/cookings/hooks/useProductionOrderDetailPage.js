import { useState } from "react"
import { useParams } from "react-router-dom"

import { useNotification } from "@/components/shared/notifications/useNotification"

import { useProductionOrder } from "./useProductionOrder"
import { productionService } from "../services/productionService"
import { resolveMissingIngredientsError } from "../dto/production.dto"

/**
 * Estado y acciones de la página de detalle de una orden de producción.
 * La página queda como compositor de layout; la presentación vive en
 * `components/ProductionOrder*`.
 */
export function useProductionOrderDetailPage() {
  const { orderId } = useParams()
  const { order, loading, error, refetch, updateOrder } = useProductionOrder(orderId)
  const notify = useNotification()

  const [executeOpen, setExecuteOpen] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [discardOpen, setDiscardOpen] = useState(false)

  // Valores de los campos editables (solo UI, sin guardado por ahora).
  // Se sincronizan con la orden durante el render (patrón de ajuste de estado).
  const [syncedOrder, setSyncedOrder] = useState(null)
  const [qtyValue, setQtyValue] = useState("")
  const [dateValue, setDateValue] = useState("")
  const [savingEdit, setSavingEdit] = useState(false)
  const [missingIngredients, setMissingIngredients] = useState(null)
  const [auditRefreshKey, setAuditRefreshKey] = useState(0)

  if (order !== syncedOrder) {
    setSyncedOrder(order)
    setMissingIngredients(null)
    if (order) {
      setQtyValue(order.planned_quantity != null ? String(Number(order.planned_quantity)) : "")
      setDateValue(order.schedule_date ? String(order.schedule_date).split("T")[0] : "")
    } else {
      setQtyValue("")
      setDateValue("")
    }
  }

  const isPlanned = order?.status === "PLANNED"
  const isDone = order?.status === "DONE"

  const initialQuantity =
    syncedOrder?.planned_quantity != null ? String(Number(syncedOrder.planned_quantity)) : ""
  const initialDate = syncedOrder?.schedule_date
    ? String(syncedOrder.schedule_date).split("T")[0]
    : ""

  const hasChanges = qtyValue !== initialQuantity || dateValue !== initialDate

  function handleQuantityChange(value) {
    setQtyValue(value)
    setMissingIngredients(null)
  }

  function handleDateChange(value) {
    setDateValue(value)
    setMissingIngredients(null)
  }

  async function handleExecute(target, payload) {
    const result = await productionService.execute(target.id, payload)
    updateOrder({ status: result?.status || "DONE" })
    await refetch({ silent: true })
    setAuditRefreshKey((key) => key + 1)
  }

  async function handleCancel(id) {
    const result = await productionService.cancel(id)
    updateOrder({ status: result?.status || "CANCELLED" })
    await refetch({ silent: true })
    setAuditRefreshKey((key) => key + 1)
  }

  async function handleDiscard(id, description) {
    await productionService.discard(id, { description: description?.trim() || undefined })
    updateOrder({ status: "DISCARDED" })
    await refetch({ silent: true })
    setAuditRefreshKey((key) => key + 1)
  }

  async function handleSave() {
    const quantity = Number(qtyValue)
    if (!qtyValue || Number.isNaN(quantity) || quantity <= 0) {
      notify.error("La cantidad debe ser un número mayor a 0.")
      return
    }
    if (!dateValue) {
      notify.error("La fecha programada es requerida.")
      return
    }

    setSavingEdit(true)
    try {
      await productionService.update(order.id, {
        planned_quantity: quantity,
        schedule_date: dateValue,
      })
      await refetch({ silent: true })
      setAuditRefreshKey((key) => key + 1)
      notify.success("Orden actualizada correctamente.")
    } catch (err) {
      const missing = resolveMissingIngredientsError(err)
      if (missing) {
        setMissingIngredients(missing)
      } else {
        notify.error(
          typeof err.response?.data?.detail === "string"
            ? err.response.data.detail
            : err.response?.data?.detail?.message || "Error al actualizar la orden.",
        )
      }
    } finally {
      setSavingEdit(false)
    }
  }

  return {
    order,
    loading,
    error,
    isPlanned,
    isDone,
    executeOpen,
    cancelOpen,
    discardOpen,
    qtyValue,
    dateValue,
    savingEdit,
    missingIngredients,
    auditRefreshKey,
    hasChanges,
    openExecute: () => setExecuteOpen(true),
    closeExecute: () => setExecuteOpen(false),
    openCancel: () => setCancelOpen(true),
    closeCancel: () => setCancelOpen(false),
    openDiscard: () => setDiscardOpen(true),
    closeDiscard: () => setDiscardOpen(false),
    handleQuantityChange,
    handleDateChange,
    dismissMissingIngredients: () => setMissingIngredients(null),
    handleExecute,
    handleCancel,
    handleDiscard,
    handleSave,
  }
}

export default useProductionOrderDetailPage
