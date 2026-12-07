import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { kegService } from '@/lib/api/kegService'
import { queryKeys } from '@/lib/query-keys'

const EMPTY = []

/** Lectura y edición de un catálogo de barriles ("states", "locations", "capacities"). */
export function useKegCatalog(catalog) {
  const queryClient = useQueryClient()
  const queryKey = queryKeys.kegs.catalog(catalog)

  const query = useQuery({ queryKey, queryFn: () => kegService.getCatalog(catalog) })
  const onSuccess = () => queryClient.invalidateQueries({ queryKey })

  const create = useMutation({
    mutationFn: (data) => kegService.createCatalogEntry(catalog, data),
    onSuccess,
  })
  const update = useMutation({
    mutationFn: ({ id, data }) => kegService.updateCatalogEntry(catalog, id, data),
    onSuccess,
  })
  const remove = useMutation({
    mutationFn: (id) => kegService.deleteCatalogEntry(catalog, id),
    onSuccess,
  })

  return {
    entries: query.data ?? EMPTY,
    loading: query.isPending,
    error: query.error ?? null,
    create,
    update,
    remove,
  }
}
