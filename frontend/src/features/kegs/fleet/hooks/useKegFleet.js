import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import { useKegCatalog } from '@/features/kegs/config'
import { kegService } from '@/lib/api/kegService'
import { queryKeys } from '@/lib/query-keys'
import { ALL, INITIAL_FILTERS, toListParams } from '../dto/kegFleet.dto'

const EMPTY = []
const PAGE_SIZE = 20

/** Keg fleet: filtered list, selection, registration and bulk state change. */
export function useKegFleet() {
  const queryClient = useQueryClient()
  const [filters, setFilters] = useState(INITIAL_FILTERS)
  const [selected, setSelected] = useState(() => new Set())
  const [page, setPage] = useState(1)

  const params = { ...toListParams(filters), page, page_size: PAGE_SIZE }
  const query = useQuery({ queryKey: queryKeys.kegs.list(params), queryFn: () => kegService.list(params) })
  const states = useKegCatalog('states')
  const locations = useKegCatalog('locations')
  const capacities = useKegCatalog('capacities')

  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.kegs.lists() })
  const register = useMutation({ mutationFn: kegService.register, onSuccess: refresh })
  const changeState = useMutation({
    mutationFn: kegService.changeState,
    onSuccess: () => {
      setSelected(new Set())
      // A state or availability filter can drop the changed kegs and empty this page.
      if (filters.state !== ALL || filters.availability !== ALL) setPage(1)
      return refresh()
    },
  })

  const kegs = query.data?.data ?? EMPTY
  const totalPages = query.data?.pagination?.total_pages ?? 0

  const setFilter = (key, value) => {
    setFilters((current) => ({ ...current, [key]: value }))
    setSelected(new Set())
    setPage(1)
  }

  // La selección es de la página visible: al cambiar de página se limpia.
  const changePage = (next) => {
    setPage(next)
    setSelected(new Set())
  }

  const toggle = (id) =>
    setSelected((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const toggleAll = () =>
    setSelected((current) => (current.size === kegs.length ? new Set() : new Set(kegs.map((keg) => keg.id))))

  return {
    kegs,
    page,
    pageSize: PAGE_SIZE,
    totalItems: query.data?.pagination?.total_items ?? 0,
    totalPages,
    changePage,
    loading: query.isPending || states.loading || locations.loading || capacities.loading,
    states: states.entries,
    locations: locations.entries,
    capacities: capacities.entries,
    filters,
    hasActiveFilters: Object.values(filters).some((value) => value !== 'all'),
    setFilter,
    clearFilters: () => {
      setFilters(INITIAL_FILTERS)
      setSelected(new Set())
      setPage(1)
    },
    selected,
    toggle,
    toggleAll,
    register,
    changeState,
  }
}
