export const ALL = 'all'
export const AVAILABLE = 'available'

export const INITIAL_FILTERS = { capacity: ALL, state: ALL, availability: ALL }

/** Query params for GET /kegs; "all" means no filter. */
export function toListParams({ capacity, state, availability }) {
  return {
    capacity_id: capacity === ALL ? undefined : capacity,
    state_id: state === ALL ? undefined : state,
    available: availability === AVAILABLE || undefined,
  }
}

export const toOptions = (entries, allLabel) => [
  { value: ALL, label: allLabel },
  ...entries.map((entry) => ({ value: String(entry.id), label: entry.name })),
]

/** id → name lookup; catalogs list only active entries, so deactivated ones get a label. */
export const nameLookup = (entries) => {
  const names = Object.fromEntries(entries.map((entry) => [entry.id, entry.name]))
  return (id) => names[id] ?? 'Desactivado'
}

export function fleetErrorMessage(err) {
  const status = err?.response?.status
  if (status === 404) return 'Algún barril o valor elegido ya no existe. Recargá la página.'
  if (status === 409) return 'Otro usuario agregó barriles al mismo tiempo. Intentá de nuevo.'
  if (status === 422) return 'Revisá los datos ingresados.'
  return 'No se pudo guardar el cambio. Intentá de nuevo.'
}
