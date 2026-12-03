import { useCallback, useRef, useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"

import { supplyService } from "../services/supplyService"
import { queryKeys } from "@/lib/query-keys"
import { useNotification } from "@/components/shared/notifications/useNotification"
import { useLocationNotification } from "./useLocationNotification"
import { useSupplyFilters } from "./useSupplyFilters"
import { useCreateSupply } from "./useCreateSupply"
import { highlightTableRow } from "../utils/highlightTableRow"

const PAGE_SIZE = 20

/**
 * Orquestador de la página de insumos: paginación server-side + filtros
 * (useSupplyFilters) + alta (useCreateSupply).
 */
export function useSuppliesPage() {
  const notify = useNotification()
  useLocationNotification(notify)
  const queryClient = useQueryClient()

  const [page, setPage] = useState(1)
  const [openModal, setOpenModal] = useState(false)
  const tableRef = useRef(null)

  const filters = useSupplyFilters()
  const { query: filterParams } = filters

  const listParams = { page, pageSize: PAGE_SIZE, ...filterParams }

  const suppliesQuery = useQuery({
    queryKey: queryKeys.supplies.list(listParams),
    queryFn: () => supplyService.getAll(listParams),
  })

  const refresh = useCallback(() => {
    setPage(1)
    queryClient.invalidateQueries({ queryKey: queryKeys.supplies.all })
  }, [queryClient])

  const changePage = useCallback((next) => setPage(next), [])

  const { createItem } = useCreateSupply({
    onCreated: () => {
      setOpenModal(false)
      refresh()
    },
    onHighlight: (id) => highlightTableRow(tableRef.current, id),
  })

  // Cualquier cambio de filtro vuelve a la primera página
  const changeFilter = (setter) => (value) => {
    setter(value)
    setPage(1)
  }

  function clearFilters() {
    filters.resetFilters()
    setPage(1)
  }

  const data = suppliesQuery.data

  return {
    data: data?.data ?? [],
    loading: suppliesQuery.isFetching,
    error: suppliesQuery.error ?? null,
    page,
    pageSize: PAGE_SIZE,
    totalItems: data?.pagination?.total_items ?? 0,
    totalPages: data?.pagination?.total_pages ?? 0,
    changePage,
    refresh,
    filters,
    hasActiveFilters: filters.hasActiveFilters,
    changeSearch: changeFilter(filters.setSearch),
    changeCategory: changeFilter(filters.setCategory),
    changeItemType: changeFilter(filters.setItemType),
    changeStock: changeFilter(filters.setStock),
    changeSortBy: changeFilter(filters.setSortBy),
    changeSortOrder: changeFilter(filters.setSortOrder),
    clearFilters,
    openModal,
    setOpenModal,
    handleCreateSupply: createItem,
    tableRef,
  }
}
