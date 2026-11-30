import { useCallback, useState } from "react"
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query"

import { supplyService } from "../services/supplyService"
import { queryKeys } from "@/lib/query-keys"

const PAGE_SIZE = 5

/**
 * Lotes paginados de un insumo/envase. El filtro de estado y la página forman
 * parte de la key, de modo que cambiar cualquiera dispara una query distinta.
 */
export function useLots(itemId, statusFilter) {
  const [page, setPage] = useState(1)
  const queryClient = useQueryClient()

  const lotsQuery = useQuery({
    queryKey: [...queryKeys.supplies.lots(itemId), { status: statusFilter ?? null, page }],
    queryFn: () => supplyService.getLots(itemId, statusFilter, page),
    enabled: Boolean(itemId),
    placeholderData: keepPreviousData,
  })

  // Invalida todas las páginas/filtros de lotes de este ítem.
  const refresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: queryKeys.supplies.lots(itemId) })
  }, [queryClient, itemId])

  const data = lotsQuery.data

  return {
    lots: data?.data ?? [],
    loading: lotsQuery.isFetching,
    error: lotsQuery.error ?? null,
    page,
    pageSize: PAGE_SIZE,
    totalItems: data?.pagination?.total_items ?? 0,
    totalPages: data?.pagination?.total_pages ?? 0,
    changePage: setPage,
    refresh,
  }
}
