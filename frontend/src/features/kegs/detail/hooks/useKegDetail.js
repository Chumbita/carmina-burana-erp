import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import { useKegCatalog } from '@/features/kegs/config'
import { kegService } from '@/lib/api/kegService'
import { queryKeys } from '@/lib/query-keys'
import { activeId } from '../dto/kegDetail.dto'

const UNCHANGED = { stateId: null, locationId: null }

/** One keg's card: what it holds, its history and the form that moves it. */
export function useKegDetail(code) {
  const queryClient = useQueryClient()
  const query = useQuery({ queryKey: queryKeys.kegs.detail(code), queryFn: () => kegService.getByCode(code) })
  const states = useKegCatalog('states')
  const locations = useKegCatalog('locations')
  const [form, setForm] = useState(UNCHANGED)

  const keg = query.data
  const stateId = form.stateId ?? activeId(states.entries, keg?.state_id)
  const locationId = form.locationId ?? activeId(locations.entries, keg?.location_id)

  const move = useMutation({
    mutationFn: (data) => kegService.move(code, data),
    onSuccess: () => setForm(UNCHANGED),
    // Also after a rejection: it usually means someone else moved the keg.
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.kegs.all }),
  })

  return {
    keg,
    loading: query.isPending || states.loading || locations.loading,
    notFound: query.error?.response?.status === 404,
    error: query.error ?? states.error ?? locations.error,
    states: states.entries,
    locations: locations.entries,
    stateId,
    locationId,
    setStateId: (value) => setForm((current) => ({ ...current, stateId: value })),
    setLocationId: (value) => setForm((current) => ({ ...current, locationId: value })),
    canMove:
      Boolean(stateId && locationId) &&
      (Number(stateId) !== keg?.state_id || Number(locationId) !== keg?.location_id),
    // An emptied keg goes to the state that closes fills ("Sucio"); without one it keeps its own.
    emptyState: states.entries.find((state) => state.closes_fill) ?? states.entries.find((s) => s.id === keg?.state_id),
    move,
  }
}
