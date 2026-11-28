/**
 * Transformaciones de payload y presentación del feature BOM.
 * Centraliza la traducción formulario → API y entidad → valores de formulario.
 */

export const BOM_STATUS = {
  ACTIVE: { label: "Vigente" },
  INACTIVE: { label: "Descontinuado" },
}

export const DEFAULT_BOM_LINE = {
  component_item_id: 0,
  quantity: 1,
  uom: null,
}

export function buildBomLinePayload(line) {
  return {
    component_item_id: line.component_item_id,
    quantity: line.quantity,
    uom: line.uom || null,
  }
}

/**
 * Payload de creación/versionado de una fórmula.
 * `valid_from` solo aplica al alta; el versionado lo omite a propósito.
 */
export function buildBomPayload(data, { includeValidFrom = true } = {}) {
  const payload = {
    parent_item_id: data.parent_item_id,
    quantity: data.quantity,
    uom_id: data.uom_id,
    lines: (data.lines ?? []).map(buildBomLinePayload),
  }

  if (includeValidFrom) {
    payload.valid_from = data.valid_from || null
  }

  return payload
}

export function toBomEditFormValues(bom) {
  return {
    parent_item_id: bom.parent_item_id,
    quantity: Number(bom.quantity) || 0,
    uom_id: bom.bom_uom_id,
    valid_from: bom.valid_from
      ? new Date(bom.valid_from).toISOString().slice(0, 16)
      : "",
    lines: (bom.lines ?? []).map((line) => ({
      component_item_id: line.component_item_id,
      quantity: Number(line.quantity) || 0,
      uom: line.uom_id ?? null,
    })),
  }
}

export function extractBomErrorMessage(err, fallback = "Error al guardar la fórmula") {
  if (err?.response?.data?.detail) return err.response.data.detail
  if (err?.message) return err.message
  return fallback
}

export function formatBomDateTime(value) {
  if (!value) return "-"
  return new Date(value).toLocaleString("es-AR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  })
}

export function formatBomDate(value) {
  if (!value) return "-"
  return new Date(value).toLocaleDateString("es-AR")
}

export function getBomStatusLabel(isActive) {
  return isActive ? BOM_STATUS.ACTIVE.label : BOM_STATUS.INACTIVE.label
}
