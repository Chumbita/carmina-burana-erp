export const lotLabel = (lot) =>
  `${lot.lot_code} · ${lot.item_name} · ${Number(lot.produced_quantity)} ${lot.uom_symbol}`

export const todayIso = () => new Date().toLocaleDateString('en-CA')

export const capacityLabel = (line) => `${Number(line.liters)} L`

/** Cantidad por capacidad: lo que cargó el usuario o, si no tocó esa capacidad, la recomendación. */
export const quantityOf = (line, quantities) => quantities[line.capacity_id] ?? line.recommended

/**
 * Barriles concretos que se van a llenar. El backend asigna los disponibles en el mismo
 * orden que `available_codes`, así que estos son los códigos que hay que buscar.
 */
export function previewKegs(lines, quantities) {
  return lines.flatMap((line) =>
    line.available_codes
      .slice(0, quantityOf(line, quantities))
      .map((code) => ({ code, capacity: capacityLabel(line) }))
  )
}

/**
 * Aviso cuando el lote no queda embarrilado completo (solo lotes medidos en litros).
 * shortcut: el lote se embarrila una sola vez (D11 abierta), así que lo que sobra no se puede completar después.
 */
const round2 = (n) => Math.round(n * 100) / 100

export function remainderWarning(lot, lines, liters) {
  if (lot?.uom_symbol?.trim().toLowerCase() !== 'l') return null
  const produced = round2(Number(lot.produced_quantity))
  const fits = round2(lines.reduce((sum, line) => sum + Number(line.liters) * line.available_codes.length, 0))
  if (fits < produced)
    return `Los barriles disponibles alcanzan para ${fits} L de ${produced} L. Faltan barriles listos para llenar.`
  if (liters > 0 && liters < produced) return `Quedan ${round2(produced - liters)} L del lote sin embarrilar.`
  return null
}

export function toFillPayload(form, lines) {
  return {
    lot_id: Number(form.lotId),
    transfer_date: form.transferDate,
    state_id: Number(form.stateId),
    location_id: Number(form.locationId),
    // Only capacities in use: the backend accepts up to 20 items and the client can define more capacities.
    items: lines
      .map((line) => ({ capacity_id: line.capacity_id, quantity: quantityOf(line, form.quantities) }))
      .filter((item) => item.quantity > 0),
  }
}

export function fillErrorMessage(err) {
  const status = err?.response?.status
  if (status === 409)
    return 'El lote ya fue embarrilado o algún barril dejó de estar disponible. Recargá la página y revisá.'
  if (status === 404) return 'Algún estado, ubicación o capacidad ya no está activo. Recargá la página.'
  if (status === 422)
    return 'Revisá los datos: al menos un barril, fecha de trasvase no futura y litros dentro de lo producido.'
  return 'No se pudo embarrilar. Intentá de nuevo.'
}
