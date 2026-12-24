// Catálogos configurables del módulo de barriles. El primer registro activo
// es el valor por defecto en los selects.
export const KEG_CATALOGS = [
  {
    key: 'states',
    title: 'Estados',
    description: 'Ciclo de vida del barril. Los aptos para llenar se ofrecen al embarrilar; los que vacían el barril cierran su lote.',
    placeholder: 'Nuevo estado',
  },
  {
    key: 'locations',
    title: 'Ubicaciones',
    description: 'Dónde puede estar un barril: cervecería, clientes o eventos.',
    placeholder: 'Nueva ubicación',
    hasKind: true,
  },
  {
    key: 'capacities',
    title: 'Capacidades',
    description: 'Volúmenes disponibles, en litros.',
    placeholder: 'Litros',
    numeric: true,
  },
]

export const LOCATION_KINDS = [
  { value: 'own', label: 'Propia' },
  { value: 'client', label: 'Cliente' },
  { value: 'event', label: 'Evento' },
]

export const locationKindLabel = (kind) =>
  LOCATION_KINDS.find((option) => option.value === kind)?.label ?? kind

/** Arma el cuerpo del request según el catálogo. */
export function toCatalogPayload(catalog, { value, kind }) {
  if (catalog.numeric) return { liters: value }
  return catalog.hasKind ? { name: value, kind } : { name: value }
}

export function catalogErrorMessage(err) {
  const status = err?.response?.status
  if (status === 409) return 'Ya existe un registro con ese nombre.'
  if (status === 422) return 'Revisá el valor ingresado.'
  return 'No se pudo guardar el cambio. Intentá de nuevo.'
}
