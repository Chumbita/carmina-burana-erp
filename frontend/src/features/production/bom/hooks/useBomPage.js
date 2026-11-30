import { useCallback, useEffect, useRef, useState } from "react"
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { bomService } from "@/lib/api/bomService"
import { queryKeys } from "@/lib/query-keys"
import { useNotification } from "@/components/shared/notifications/useNotification"

const PAGE_SIZE = 20

/**
 * Orquestador de la página de fórmulas: listado paginado server-side,
 * búsqueda con debounce y alta de BOM (mutación con invalidación del
 * catálogo de fórmulas y de ítems, ya que cambia `has_active_bom`).
 */
export function useBomPage() {
  const notify = useNotification()
  const queryClient = useQueryClient()

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [openModal, setOpenModal] = useState(false)
  const tableRef = useRef(null)

  // Debounce de la búsqueda (estado de UI local).
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 350)
    return () => clearTimeout(t)
  }, [search])

  const listParams = {
    page,
    pageSize: PAGE_SIZE,
    q: debouncedSearch || undefined,
    sortBy: "name",
    sortOrder: "asc",
  }

  const bomsQuery = useQuery({
    queryKey: queryKeys.boms.list(listParams),
    queryFn: () => bomService.getAll(listParams),
    placeholderData: keepPreviousData,
  })

  const createBom = useMutation({
    mutationFn: (data) => bomService.create(data),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.boms.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.items.all }),
      ]).catch(() => {}),
  })

  const refresh = useCallback(() => {
    setPage(1)
    queryClient.invalidateQueries({ queryKey: queryKeys.boms.all })
  }, [queryClient])

  const changePage = useCallback((next) => setPage(next), [])

  async function handleCreateBom(data) {
    try {
      await createBom.mutateAsync(data)
      refresh()
      notify.success("Fórmula creada exitosamente")
      setOpenModal(false)
    } catch (error) {
      const msg = error?.response?.data?.detail || error?.message || "Error al crear la fórmula"
      notify.error(msg)
      throw error
    }
  }

  const data = bomsQuery.data

  return {
    data: data?.data ?? [],
    loading: bomsQuery.isFetching,
    error: bomsQuery.error ?? null,
    page,
    totalItems: data?.pagination?.total_items ?? 0,
    totalPages: data?.pagination?.total_pages ?? 0,
    pageSize: PAGE_SIZE,
    search,
    setSearch,
    changePage,
    refresh,
    openModal,
    setOpenModal,
    handleCreateBom,
    tableRef,
  }
}
