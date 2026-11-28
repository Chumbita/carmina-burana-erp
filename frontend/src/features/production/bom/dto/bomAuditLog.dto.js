/**
 * Transformaciones y etiquetas del historial de auditoría de fórmulas.
 */

export const AUDIT_ACTION_LABELS = {
  CREATED: "Creado",
  UPDATED: "Modificación",
}

export const AUDIT_ACTION_STYLES = {
  CREATED: "bg-green-100 text-green-800",
  UPDATED: "bg-blue-100 text-blue-800",
}

export const AUDIT_HEADER_FIELD_LABELS = {
  quantity: "Cantidad",
  uom_id: "UOM",
  uom_symbol: "UOM",
}

/**
 * Campos del header del BOM que se muestran en el diff (excluye versionado).
 */
const HEADER_KEYS = ["quantity", "uom_id", "uom_symbol"]

export function formatAuditDate(dateStr) {
  return new Date(dateStr).toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function computeHeaderChanges(oldData, newData, action) {
  if (action === "CREATED") return []
  if (!oldData || !newData) return []
  return HEADER_KEYS.filter((key) => oldData[key] !== newData[key])
}

export function computeLineChanges(oldData, newData) {
  const oldLines = oldData?.lines || []
  const newLines = newData?.lines || []

  const oldMap = new Map(oldLines.map((line) => [line.component_item_id, line]))
  const newMap = new Map(newLines.map((line) => [line.component_item_id, line]))

  const allIds = new Set([...oldMap.keys(), ...newMap.keys()])
  const changes = []

  for (const id of allIds) {
    const oldLine = oldMap.get(id)
    const newLine = newMap.get(id)

    if (oldLine && !newLine) {
      changes.push({
        component_item_id: id,
        component_name: oldLine.component_name || `Item #${id}`,
        type: "removed",
        oldQty: oldLine.quantity,
        newQty: null,
        oldUom: oldLine.uom_symbol,
        newUom: null,
      })
    } else if (!oldLine && newLine) {
      changes.push({
        component_item_id: id,
        component_name: newLine.component_name || `Item #${id}`,
        type: "added",
        oldQty: null,
        newQty: newLine.quantity,
        oldUom: null,
        newUom: newLine.uom_symbol,
      })
    } else if (oldLine && newLine) {
      const qtyChanged = oldLine.quantity !== newLine.quantity
      const uomChanged = oldLine.uom_symbol !== newLine.uom_symbol
      if (qtyChanged || uomChanged) {
        changes.push({
          component_item_id: id,
          component_name:
            newLine.component_name || oldLine.component_name || `Item #${id}`,
          type: "modified",
          oldQty: oldLine.quantity,
          newQty: newLine.quantity,
          oldUom: oldLine.uom_symbol,
          newUom: newLine.uom_symbol,
        })
      }
    }
  }

  return changes
}

/**
 * Enriquece los logs crudos de la API con datos de display.
 */
export function enrichBomAuditLogs(logs, userMap) {
  return logs.map((log) => ({
    ...log,
    userName: userMap[log.user_id] || `Usuario #${log.user_id}`,
    oldVersion: log.old_data?.version ?? null,
    newVersion: log.new_data?.version ?? null,
    changedHeaderKeys: computeHeaderChanges(log.old_data, log.new_data, log.action),
    changedLines: computeLineChanges(log.old_data, log.new_data),
  }))
}
