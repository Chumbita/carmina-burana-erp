import { useCallback, useEffect, useRef, useState } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { ITEMS_PER_PAGE } from '../constants/supplyEntry.constants'
import { supplyEntryService } from '../services/supplyEntryService'
import { buildSupplyEntryPayload } from '../dto/supplyEntry.dto'
import { useNotification } from '@/components/shared/notifications/useNotification'
import { queryKeys } from '@/lib/query-keys'

/**
 * Orquestador de la página de ingresos de insumos: listado paginado/filtrado
 * server-side y alta de ingresos. El impacto en stock se refleja invalidando
 * el catálogo de insumos e ítems junto con el propio módulo.
 */
export function useSupplyEntryPage() {
  const notify = useNotification()
  const queryClient = useQueryClient()

  const [openModal, setOpenModal] = useState(false)
  const [selectedEntryId, setSelectedEntryId] = useState(null)
  const [showDetail, setShowDetail] = useState(false)

  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [supplierFilter, setSupplierFilter] = useState('all')
  const [page, setPage] = useState(1)
  const notifiedErrorRef = useRef(null)

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 350)
    return () => clearTimeout(timer)
  }, [search])

  const supplierId = supplierFilter !== 'all' ? Number(supplierFilter) : undefined

  // Los filtros forman parte de la key; null evita colisiones entre
  // combinaciones (undefined desaparece al serializar la key).
  const listParams = {
    page,
    pageSize: ITEMS_PER_PAGE,
    supplierId: supplierId ?? null,
    dateFrom: dateFrom || null,
    dateTo: dateTo || null,
    q: debouncedSearch || null,
  }

  const entriesQuery = useQuery({
    queryKey: queryKeys.supplyEntries.list(listParams),
    queryFn: () =>
      supplyEntryService.getAll({
        page,
        pageSize: ITEMS_PER_PAGE,
        supplierId,
        dateFrom,
        dateTo,
        q: debouncedSearch,
      }),
    placeholderData: keepPreviousData,
  })

  // El error de listado se notifica una sola vez por error observado.
  useEffect(() => {
    const error = entriesQuery.error
    if (!error || error === notifiedErrorRef.current) return
    notifiedErrorRef.current = error
    notify.error(error.response?.data?.detail || error.message || 'Error al cargar los datos')
  }, [entriesQuery.error, notify])

  const createMutation = useMutation({
    mutationFn: (formData) => supplyEntryService.create(buildSupplyEntryPayload(formData)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.supplyEntries.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.supplies.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.items.all })
    },
  })

  const refresh = useCallback(() => {
    setPage(1)
    queryClient.invalidateQueries({ queryKey: queryKeys.supplyEntries.all })
  }, [queryClient])

  const { mutateAsync: createSupplyEntry } = createMutation

  const changePage = useCallback(newPage => {
    setPage(newPage)
  }, [])

  const handleCreateSupplyEntry = useCallback(async (formData) => {
    try {
      const createdEntry = await createSupplyEntry(formData)

      notify.success(`Abastecimiento ${createdEntry.document_number} registrado correctamente`)
      setOpenModal(false)
      refresh()
    } catch (err) {
      notify.error(err.response?.data?.detail || 'Error al registrar el abastecimiento')
    }
  }, [createSupplyEntry, notify, refresh])

  const handleViewDetail = useCallback((entryId) => {
    setSelectedEntryId(entryId)
    setShowDetail(true)
  }, [])

  const handleCloseDetail = useCallback(() => {
    setShowDetail(false)
    setSelectedEntryId(null)
  }, [])

  const data = entriesQuery.data
  const totalItems = data?.pagination?.total_items ?? 0
  const totalPages = data?.pagination?.total_pages ?? 0
  const hasActiveFilters = Boolean(
    debouncedSearch || dateFrom || dateTo || supplierFilter !== 'all'
  )

  return {
    data: data?.data ?? [],
    loading: entriesQuery.isFetching,
    error: entriesQuery.error ?? null,
    search,
    dateFrom,
    dateTo,
    supplierFilter,
    page,
    totalItems,
    totalPages,
    // Con filtros activos el vacío es "sin resultados", no "sin registros".
    hasEntries: hasActiveFilters || totalItems > 0,
    openModal,
    selectedEntryId,
    showDetail,
    setSearch,
    setDateFrom,
    setDateTo,
    setSupplierFilter,
    setOpenModal,
    changePage,
    refresh,
    handleCreateSupplyEntry,
    handleViewDetail,
    handleCloseDetail,
  }
}
