import { useCallback, useEffect, useRef, useState } from "react"
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { useNotification } from "@/components/shared/notifications/useNotification"
import { useLocationNotification } from "@/features/inventory/supplies"
import { queryKeys } from "@/lib/query-keys"
import { productionService } from "../services/productionService"

const PAGE_SIZE = 20

/**
 * Página de órdenes de producción pendientes ("en curso").
 * El listado se cachea bajo `queryKeys.cookings.incomplete()` + filtros; las
 * mutaciones (planificar/ejecutar/cancelar) invalidan producción, insumos e
 * ítems para reflejar el descuento de stock al instante.
 */
export function useProductionsIncompletePage() {
  const notify = useNotification()
  useLocationNotification(notify)
  const queryClient = useQueryClient()

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [sortBy, setSortBy] = useState("schedule_date")
  const [sortOrder, setSortOrder] = useState("asc")

  const [openModal, setOpenModal] = useState(false)
  const tableRef = useRef(null)

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 350)
    return () => clearTimeout(t)
  }, [search])

  const listParams = {
    page,
    pageSize: PAGE_SIZE,
    q: debouncedSearch || undefined,
    sortBy,
    sortOrder,
  }

  const productionsQuery = useQuery({
    queryKey: [...queryKeys.cookings.incomplete(), listParams],
    queryFn: () => productionService.getIncomplete(listParams),
    placeholderData: keepPreviousData,
  })

  const invalidateProductionCaches = useCallback(
    () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.cookings.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.supplies.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.items.all }),
      ]).catch(() => {}),
    [queryClient],
  )

  const planProduction = useMutation({
    mutationFn: (payload) => productionService.plan(payload),
    onSuccess: invalidateProductionCaches,
  })

  const executeProduction = useMutation({
    mutationFn: ({ id, data }) => productionService.execute(id, data),
    onSuccess: invalidateProductionCaches,
  })

  const cancelProductionMutation = useMutation({
    mutationFn: (id) => productionService.cancel(id),
    onSuccess: invalidateProductionCaches,
  })

  const refresh = useCallback(() => {
    setPage(1)
    queryClient.invalidateQueries({ queryKey: queryKeys.cookings.all })
  }, [queryClient])

  const changePage = useCallback((next) => setPage(next), [])

  function handleNotificationClick(id) {
    if (id && tableRef.current) {
      const row = tableRef.current.querySelector(`[data-production-id="${id}"]`)
      if (row) {
        row.scrollIntoView({ behavior: "smooth", block: "center" })
        row.classList.add("bg-green-100", "dark:bg-green-900")
        setTimeout(() => row.classList.remove("bg-green-100", "dark:bg-green-900"), 2000)
      }
    }
  }

  async function handlePlanProduction(formData) {
    const payload = {
      item_id: formData.item_id,
      bom_id: formData.bom_id,
      planned_quantity: formData.planned_quantity,
      schedule_date: formData.schedule_date || undefined,
      description: formData.description || undefined,
    }
    const created = await planProduction.mutateAsync(payload)
    refresh()
    notify.success("Orden de producción planificada", {
      onClick: () => handleNotificationClick(created.id),
    })
    setOpenModal(false)
    return created
  }

  async function handleExecuteProduction(order, producedData) {
    return executeProduction.mutateAsync({ id: order.id, data: producedData })
  }

  async function cancelProduction(id) {
    return cancelProductionMutation.mutateAsync(id)
  }

  const data = productionsQuery.data

  return {
    data: data?.data ?? [],
    loading: productionsQuery.isFetching,
    error: productionsQuery.error ?? null,
    page,
    totalItems: data?.pagination?.total_items ?? 0,
    totalPages: data?.pagination?.total_pages ?? 0,
    pageSize: PAGE_SIZE,
    search,
    sortBy,
    sortOrder,
    setSearch,
    setSortBy,
    setSortOrder,
    changePage,
    refresh,
    openModal,
    setOpenModal,
    handlePlanProduction,
    handleExecuteProduction,
    cancelProduction,
    tableRef,
  }
}
