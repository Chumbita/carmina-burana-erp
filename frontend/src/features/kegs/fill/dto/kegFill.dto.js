// Mismo formato que genera el backend (keg_code_prefix): letras, números y guiones.
// shortcut: ID temporal por ciclo (decisión D1 abierta); si pasa a ID fijo, esto cambia.
// La vista previa numera desde 01; si otro producto ya usó el mismo código de lote, el backend sigue la numeración.
const codePrefix = (lotCode) => lotCode.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
export const kegCode = (lotCode, number) => `${codePrefix(lotCode)}-${String(number).padStart(2, '0')}`

export const lotLabel = (lot) =>
  `${lot.lot_code} · ${lot.item_name} · ${Number(lot.produced_quantity)} ${lot.uom_symbol}`

export const todayIso = () => new Date().toLocaleDateString('en-CA')

/** Un renglón por barril a crear, en el orden de las capacidades. */
export function previewKegs(lot, capacities, quantities) {
  if (!lot) return []
  const rows = []
  for (const capacity of capacities) {
    for (let i = 0; i < (quantities[capacity.id] ?? 0); i += 1) {
      rows.push({ code: kegCode(lot.lot_code, rows.length + 1), capacity: capacity.name })
    }
  }
  return rows
}

export function toFillPayload(form, capacities) {
  return {
    lot_id: Number(form.lotId),
    transfer_date: form.transferDate,
    state_id: Number(form.stateId),
    location_id: Number(form.locationId),
    items: capacities.map((c) => ({ capacity_id: c.id, quantity: form.quantities[c.id] ?? 0 })),
  }
}

export function fillErrorMessage(err) {
  const status = err?.response?.status
  if (status === 409) return 'Ese lote ya fue embarrilado.'
  if (status === 404) return 'Algún estado, ubicación o capacidad ya no está activo. Recargá la página.'
  if (status === 422)
    return 'Revisá los datos: al menos un barril, fecha de trasvase no futura y litros dentro de lo producido.'
  return 'No se pudo embarrilar. Intentá de nuevo.'
}
