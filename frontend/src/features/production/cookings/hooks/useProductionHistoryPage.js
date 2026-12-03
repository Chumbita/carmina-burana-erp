import { useCallback, useEffect, useState } from "react"
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { queryKeys } from "@/lib/query-keys"
import { productionService } from "../services/productionService"

const PAGE_SIZE = 20
const DATE_DEBOUNCE_MS = 300

function useDebounce(value, delay) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}

export function todayStr() {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

/**
 * Historial de producciones paginado y filtrado.
 * La key de cache NO incluye `dateTo` a propósito: solo `dateFrom` dispara el
 * fetch (mismo comportamiento previo), y `dateTo` se envía al momento de pedir.
 */
export function useProductionHistoryPage() {
  const queryClient = useQueryClient()

  const [page, setPage] = useState(1)

  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("ALL")
  const [dateField, setDateField] = useState("")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState(todayStr)
  const [sortBy, setSortBy] = useState("production_date")
  const [sortOrder, setSortOrder] = useState("desc")

  // Debounce para search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 350)
    return () => clearTimeout(t)
  }, [search])

  const debouncedDateFrom = useDebounce(dateFrom, DATE_DEBOUNCE_MS)

  const filterParams = {
    page,
    pageSize: PAGE_SIZE,
    q: debouncedSearch || undefined,
    status: statusFilter !== "ALL" ? statusFilter : undefined,
    dateField: debouncedDateFrom ? dateField : undefined,
    dateFrom: debouncedDateFrom || undefined,
    sortBy,
    sortOrder,
  }

  const historyQuery = useQuery({
    queryKey: queryKeys.cookings.history(filterParams),
    queryFn: () =>
      productionService.getHistory({
        ...filterParams,
        dateTo: debouncedDateFrom ? dateTo || undefined : undefined,
      }),
    placeholderData: keepPreviousData,
  })

  const discardMutation = useMutation({
    mutationFn: ({ id, data }) => productionService.discard(id, data),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.cookings.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.supplies.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.items.all }),
      ]).catch(() => {}),
  })

  const refresh = useCallback(() => {
    setPage(1)
    queryClient.invalidateQueries({ queryKey: queryKeys.cookings.all })
  }, [queryClient])

  const changePage = useCallback((next) => setPage(next), [])

  const handleDateFieldChange = useCallback((v) => {
    setDateField(v)
    setPage(1)
  }, [])

  async function discardProduction(orderId, discardData) {
    const updated = await discardMutation.mutateAsync({ id: orderId, data: discardData })
    refresh()
    return updated
  }

  const data = historyQuery.data

  return {
    data: data?.data ?? [],
    loading: historyQuery.isFetching,
    error: historyQuery.error ?? null,
    page,
    totalItems: data?.pagination?.total_items ?? 0,
    totalPages: data?.pagination?.total_pages ?? 0,
    pageSize: PAGE_SIZE,
    search,
    statusFilter,
    dateField,
    dateFrom,
    dateTo,
    sortBy,
    sortOrder,
    setSearch,
    setStatusFilter,
    handleDateFieldChange,
    setDateFrom,
    setDateTo,
    setSortBy,
    setSortOrder,
    changePage,
    refresh,
    discardProduction,
  }
}
