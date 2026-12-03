import { useCallback, useState } from "react"
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query"

import { transactionService } from "@/lib/api/transactionService"
import { queryKeys } from "@/lib/query-keys"

const PAGE_SIZE = 10

/**
 * Movimientos de stock paginados de un ítem.
 * `refetch` conserva la firma previa: vuelve a la primera página e invalida
 * el subrecurso de transacciones.
 */
export function useTransactions(itemId) {
  const [page, setPage] = useState(1)
  const queryClient = useQueryClient()

  const transactionsQuery = useQuery({
    queryKey: [...queryKeys.items.transactions(itemId), { page }],
    queryFn: () => transactionService.getByItemId(itemId, page, PAGE_SIZE),
    enabled: Boolean(itemId),
    placeholderData: keepPreviousData,
  })

  const refetch = useCallback(() => {
    setPage(1)
    return queryClient.invalidateQueries({ queryKey: queryKeys.items.transactions(itemId) })
  }, [queryClient, itemId])

  const data = transactionsQuery.data

  return {
    transactions: data?.data ?? [],
    loading: transactionsQuery.isFetching,
    error: transactionsQuery.error ?? null,
    page,
    pageSize: PAGE_SIZE,
    totalItems: data?.pagination?.total_items ?? 0,
    totalPages: data?.pagination?.total_pages ?? 0,
    changePage: setPage,
    refetch,
  }
}
