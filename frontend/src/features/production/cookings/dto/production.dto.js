/**
 * Transformaciones de payload y presentación del feature de cocciones.
 * Centraliza la traducción formulario → API y los cálculos de receta.
 */

import { formatCurrency } from "@/lib/utils/formatters"

export const PRODUCTION_STATUS_CONFIG = {
  PLANNED: { className: "bg-slate-100 text-slate-800 border-slate-200", label: "Planeada" },
  DONE: { className: "bg-emerald-50 text-emerald-700 border-emerald-200", label: "Completada" },
  CANCELLED: { className: "bg-red-50 text-red-700 border-red-200", label: "Cancelada" },
  DISCARDED: { className: "bg-slate-100 text-slate-500 border-slate-200", label: "Descartada" },
}

const FALLBACK_STATUS = { className: "bg-gray-100 text-gray-800" }

export function getProductionStatus(status) {
  return (
    PRODUCTION_STATUS_CONFIG[status] || { ...FALLBACK_STATUS, label: status }
  )
}

/** Fecha YYYY-MM-DD[THH:mm] → dd/mm/yyyy sin desfase de zona horaria. */
export function formatShortDate(value) {
  if (!value) return ""
  const [datePart] = String(value).split("T")
  const [year, month, day] = datePart.split("-")
  return year && month && day ? `${day}/${month}/${year}` : datePart
}

/** Escala las líneas de la receta a la cantidad planificada. */
export function scaleBomLines(selectedBom, plannedQuantity) {
  const lines = selectedBom?.lines || []
  const bomBaseQuantity = Number(selectedBom?.quantity || 1)

  if (bomBaseQuantity <= 0) return lines

  const scale = Number(plannedQuantity) / bomBaseQuantity
  return lines.map((line) => ({
    ...line,
    quantity: Number(line.quantity || 0) * scale,
  }))
}

export function hasValidRecipe({ isItemSelected, bomLoading, selectedBom }) {
  return (
    isItemSelected &&
    !bomLoading &&
    selectedBom !== null &&
    (selectedBom?.version !== undefined || selectedBom?.lines !== undefined)
  )
}

export function buildPlanPayload(formData) {
  return {
    item_id: formData.item_id,
    bom_id: formData.bom_id,
    planned_quantity: formData.planned_quantity,
    schedule_date: formData.schedule_date || undefined,
    description: formData.description || undefined,
  }
}

export function buildExecutePayload(data, order) {
  return {
    produced_quantity: Number(data.produced_quantity || 0),
    lot_code: data.lot_code,
    production_date: data.production_date ? data.production_date.split("T")[0] : undefined,
    expiration_date: data.expiration_date,
    unit_cost: data.unit_cost ?? Number(order?.unit_cost ?? order?.estimated_unit_cost ?? 0),
  }
}

export function buildPlanningUpdatePayload({ quantity, scheduleDate }) {
  return {
    planned_quantity: quantity,
    schedule_date: scheduleDate,
  }
}

/**
 * Normaliza el error de stock insuficiente que devuelve el backend.
 * Devuelve `null` cuando el error no describe insumos faltantes.
 */
export function resolveMissingIngredientsError(err, fallbackMessage = null) {
  const detail = err?.response?.data?.detail
  if (detail?.missing && Array.isArray(detail.missing)) {
    return {
      message: detail.message || fallbackMessage || undefined,
      missing: detail.missing,
    }
  }
  return null
}

export function extractProductionErrorMessage(err, fallback = "Ocurrió un error inesperado.") {
  const detail = err?.response?.data?.detail
  if (typeof detail === "string") return detail
  return detail?.message || fallback
}

/**
 * Etiquetas de costo unitario y total de una orden, listas para mostrar.
 * El total usa la cantidad producida cuando la orden ya no está planificada.
 */
export function resolveOrderCostLabels(order) {
  const unitCost =
    order?.unit_cost > 0
      ? `${formatCurrency(order.unit_cost)}/${order?.base_uom_symbol ?? ""}`
      : "-"

  if (!order?.unit_cost || order.unit_cost <= 0) {
    return { unitCost, totalCost: "-" }
  }

  const quantity =
    order.status === "PLANNED"
      ? Number(order.planned_quantity)
      : Number(order.produced_quantity)

  const totalCost =
    !quantity || quantity <= 0 ? "-" : formatCurrency(Number(order.unit_cost) * quantity)

  return { unitCost, totalCost }
}
