import { formatDateTime } from '@/lib/utils/formatters'

/** The API sends UTC timestamps without an offset; mark them as UTC so they show in local time. */
export const formatUtc = (value) => formatDateTime(value && `${value}Z`)

/** "Sucio → Sanitizado", or null when it did not change. */
export const changeLabel = (from, to) => (from === to ? null : `${from} → ${to}`)

/** The current id as a select value, or '' when that entry was deactivated and must be chosen again. */
export const activeId = (entries, id) => (entries.some((entry) => entry.id === id) ? String(id) : '')

export function moveErrorMessage(err) {
  const status = err?.response?.status
  if (status === 404) return 'El barril o el valor elegido ya no existe. Recargá la página.'
  if (status === 422) return 'El barril ya cambió. Revisá cómo está ahora e intentá de nuevo.'
  return 'No se pudo guardar el cambio. Intentá de nuevo.'
}
