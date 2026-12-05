import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { kegService } from '@/lib/api/kegService'
import { queryKeys } from '@/lib/query-keys'
import { useKegCatalog } from '@/features/kegs/config'
import { previewKegs, toFillPayload, todayIso } from '../dto/kegFill.dto'

const EMPTY = []
const firstId = (entries) => (entries[0] ? String(entries[0].id) : '')

/** Estado del formulario de embarrilado y su envío. */
export function useKegFill() {
  const queryClient = useQueryClient()
  const lotsQuery = useQuery({
    queryKey: queryKeys.kegs.fillableLots(),
    queryFn: kegService.getFillableLots,
  })
  const states = useKegCatalog('states')
  const locations = useKegCatalog('locations')
  const capacities = useKegCatalog('capacities')

  const [form, setForm] = useState({ lotId: '', transferDate: todayIso(), stateId: '', locationId: '', quantities: {} })
  const lots = lotsQuery.data ?? EMPTY

  // Estado y ubicación arrancan en el primero de cada lista (orden por id), sin valores fijos.
  const values = {
    ...form,
    stateId: form.stateId || firstId(states.entries),
    locationId: form.locationId || firstId(locations.entries),
  }
  const lot = lots.find((l) => String(l.lot_id) === values.lotId)
  const preview = previewKegs(lot, capacities.entries, values.quantities)
  const liters = capacities.entries.reduce(
    (sum, c) => sum + Number(c.liters) * (values.quantities[c.id] ?? 0),
    0
  )

  const setField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }))
  const setQuantity = (capacityId, quantity) =>
    setForm((prev) => ({ ...prev, quantities: { ...prev.quantities, [capacityId]: Math.max(0, quantity) } }))
  const reset = () => setForm((prev) => ({ ...prev, lotId: '', quantities: {} }))

  const fill = useMutation({
    mutationFn: () => kegService.fill(toFillPayload(values, capacities.entries)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.kegs.fillableLots() })
      reset()
    },
  })

  return {
    lots,
    lot,
    states: states.entries,
    locations: locations.entries,
    capacities: capacities.entries,
    loading: lotsQuery.isPending || states.loading || locations.loading || capacities.loading,
    values,
    preview,
    liters,
    setField,
    setQuantity,
    reset,
    fill,
  }
}
