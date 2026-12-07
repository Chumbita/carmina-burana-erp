import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { kegService } from '@/lib/api/kegService'
import { queryKeys } from '@/lib/query-keys'
import { useKegCatalog } from '@/features/kegs/config'
import { previewKegs, quantityOf, toFillPayload, todayIso } from '../dto/kegFill.dto'

const EMPTY = []
const firstId = (entries) => (entries[0] ? String(entries[0].id) : '')
// Decisión D2: al embarrilar, los barriles pasan a "Embarrilado" si ese estado existe.
const filledStateId = (states) =>
  String(states.find((s) => s.name.toLowerCase() === 'embarrilado')?.id ?? firstId(states))

/** Estado del formulario de embarrilado y su envío. */
export function useKegFill() {
  const queryClient = useQueryClient()
  const lotsQuery = useQuery({
    queryKey: queryKeys.kegs.fillableLots(),
    queryFn: kegService.getFillableLots,
  })
  const states = useKegCatalog('states')
  const locations = useKegCatalog('locations')

  const [form, setForm] = useState({ lotId: '', transferDate: todayIso(), stateId: '', locationId: '', quantities: {} })
  const lots = lotsQuery.data ?? EMPTY

  const planQuery = useQuery({
    queryKey: queryKeys.kegs.fillPlan(form.lotId),
    queryFn: () => kegService.getFillPlan(form.lotId),
    enabled: Boolean(form.lotId),
  })
  const lines = planQuery.data?.lines ?? EMPTY

  const values = {
    ...form,
    stateId: form.stateId || filledStateId(states.entries),
    locationId: form.locationId || firstId(locations.entries),
  }
  const lot = lots.find((l) => String(l.lot_id) === values.lotId)
  const preview = previewKegs(lines, values.quantities)
  const liters = lines.reduce((sum, line) => sum + Number(line.liters) * quantityOf(line, values.quantities), 0)

  // Al cambiar de lote se vuelve a la recomendación de ese lote.
  const setField = (field, value) =>
    setForm((prev) => ({ ...prev, [field]: value, ...(field === 'lotId' && { quantities: {} }) }))
  const setQuantity = (line, quantity) =>
    setForm((prev) => ({
      ...prev,
      quantities: {
        ...prev.quantities,
        [line.capacity_id]: Math.min(Math.max(0, quantity), line.available_codes.length),
      },
    }))
  const reset = () => setForm((prev) => ({ ...prev, lotId: '', quantities: {} }))

  const fill = useMutation({
    mutationFn: () => kegService.fill(toFillPayload(values, lines)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.kegs.all })
      reset()
    },
  })

  return {
    lots,
    lot,
    lines,
    states: states.entries,
    locations: locations.entries,
    loading: lotsQuery.isPending || states.loading || locations.loading,
    planLoading: planQuery.isFetching,
    planError: planQuery.error,
    values,
    preview,
    liters,
    setField,
    setQuantity,
    reset,
    fill,
  }
}
