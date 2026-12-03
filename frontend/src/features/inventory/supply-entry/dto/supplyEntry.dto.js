import { parseSupplyEntryDateTime } from '../constants/supplyEntry.constants'

const CANCELLED_STATUS = 'CANCELED'

/**
 * Transformaciones de datos del feature supply-entry.
 * Mantienen la API (snake_case) separada del shape que consumen los componentes.
 */

export function isCancelledStatus(status) {
  return status === CANCELLED_STATUS
}

/**
 * Normaliza la respuesta de /supply-entries/{id} al shape de la vista de detalle.
 */
export function normalizeEntry(entry) {
  if (!entry) return entry

  return {
    ...entry,
    status: isCancelledStatus(entry.status) ? 'cancelled' : 'active',
    reception_number: entry.document_number,
    supplier: entry.supplier?.name ?? 'Sin proveedor',
    supplierId: entry.supplier?.id ?? null,
    invoiceNumber: entry.document_number,
    total_cost: Number(entry.total_cost ?? 0),
    annulledAt: entry.canceled_at,
    annulmentReason: entry.cancellation_reason,
    rawEntryDate: entry.entry_date,
    items: (entry.lines ?? []).map((line) => ({
      id: line.lot_id ?? line.item?.id,
      lineId: line.lot_id ?? undefined,
      supply_id: line.item?.id,
      supply_name: line.item?.name,
      amount: Number(line.quantity ?? 0),
      unit_cost: Number(line.unit_cost ?? 0),
      expire_date: line.expiration_date?.split('T')[0],
      lot_code: line.lot_code,
      comment: line.comment,
      batch: {
        id: line.lot_id,
        lot_code: line.lot_code,
        initial_amount: Number(line.quantity ?? 0),
        current_amount: Number(line.quantity ?? 0),
      },
    })),
  }
}

/**
 * Adapta el detalle normalizado a los valores iniciales del formulario de edición.
 */
export function toSupplyEntryFormValues(entry) {
  if (!entry) return null

  return {
    supplierId: entry.supplierId ?? 0,
    entryDate: entry.rawEntryDate?.slice(0, 16) ?? '',
    invoiceNumber: entry.invoiceNumber ?? '',
    description: entry.description ?? '',
    items: (entry.items ?? []).map((item) => ({
      lineId: item.lineId,
      supplyId: item.supply_id ?? 0,
      quantity: item.amount,
      unitCost: item.unit_cost,
      expirationDate: item.expire_date ?? '',
      batchNumber: item.lot_code ?? '',
      comment: item.comment ?? '',
    })),
  }
}

function buildSupplyEntryHeaderPayload(formData) {
  return {
    supplier_id: formData.supplierId,
    document_number: formData.invoiceNumber || undefined,
    entry_date: parseSupplyEntryDateTime(formData.entryDate),
    description: formData.description || undefined,
  }
}

function buildSupplyEntryLinePayload(item) {
  return {
    item_id: item.supplyId,
    quantity: item.quantity,
    unit_cost: item.unitCost,
    expiration_date: new Date(item.expirationDate).toISOString(),
    lot_code: item.batchNumber || undefined,
    comment: item.comment || undefined,
  }
}

function buildSupplyEntryUpdateLinePayload(item) {
  return {
    ...buildSupplyEntryLinePayload(item),
    // En edición null comunica explícitamente que el usuario limpió el lote.
    lot_code: item.batchNumber?.trim() || null,
  }
}

/**
 * Convierte el form de react-hook-form al payload de POST /supply-entries.
 */
export function buildSupplyEntryPayload(formData) {
  return {
    ...buildSupplyEntryHeaderPayload(formData),
    lines: (formData.items ?? []).map(buildSupplyEntryLinePayload),
  }
}

const LINE_FIELDS = [
  'lineId',
  'supplyId',
  'quantity',
  'unitCost',
  'expirationDate',
  'batchNumber',
  'comment',
]

/**
 * Compara los valores normalizados del draft con la instantánea inicial.
 */
export function supplyEntryLinesChanged(items = [], initialItems = []) {
  if (items.length !== initialItems.length) return true

  return items.some((item, index) =>
    LINE_FIELDS.some((field) => (item[field] ?? '') !== (initialItems[index][field] ?? '')),
  )
}

/**
 * PATCH de cabecera y, sólo si cambiaron, reemplazo completo de líneas.
 */
export function buildUpdateSupplyEntryPayload(formData, initialData) {
  const payload = buildSupplyEntryHeaderPayload(formData)

  if (!supplyEntryLinesChanged(formData.items, initialData?.items)) {
    return payload
  }

  return {
    ...payload,
    lines: (formData.items ?? []).map((item) => ({
      ...(item.lineId ? { line_id: item.lineId } : {}),
      ...buildSupplyEntryUpdateLinePayload(item),
    })),
  }
}

/**
 * Agrega el número de fila correlativo que muestra la tabla de ingresos.
 */
export function mapSupplyEntryRows(entries = [], page = 1, pageSize = 20) {
  return entries.map((entry, index) => ({
    ...entry,
    row_number: (page - 1) * pageSize + index + 1,
  }))
}

export function sumEntryItemsAmount(entry) {
  return (entry?.items ?? []).reduce((total, item) => total + Number(item.amount || 0), 0)
}
