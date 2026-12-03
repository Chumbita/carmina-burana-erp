import { useCallback, useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { useNotification } from '@/components/shared/notifications/useNotification'
import { cleanSupplier } from '../dto/supplier.dto'
import { supplierService } from '@/lib/api/supplierService'
import { queryKeys } from '@/lib/query-keys'

const PAGE_SIZE = 20
const DEFAULT_STATUS = 'ACTIVE'

export function useSuppliersPage() {
  const notify = useNotification()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState(DEFAULT_STATUS)
  const [page, setPage] = useState(1)
  const [openForm, setOpenForm] = useState(false)
  const [editingSupplier, setEditingSupplier] = useState(null)
  const notifiedErrorRef = useRef(null)

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 350)
    return () => clearTimeout(t)
  }, [search])

  const queryTerm = debouncedSearch || undefined

  const suppliersQuery = useQuery({
    queryKey: queryKeys.suppliers.list({ page, q: queryTerm ?? null, status: statusFilter }),
    queryFn: () =>
      supplierService.getAll({
        page,
        pageSize: PAGE_SIZE,
        q: queryTerm,
        status: statusFilter,
      }),
  })

  // El error de listado se notifica una sola vez por error observado.
  useEffect(() => {
    const error = suppliersQuery.error
    if (!error || error === notifiedErrorRef.current) return
    notifiedErrorRef.current = error
    notify.error(error.response?.data?.detail || 'Error al cargar proveedores')
  }, [suppliersQuery.error, notify])

  const saveSupplierMutation = useMutation({
    mutationFn: ({ id, payload }) =>
      id ? supplierService.update(id, payload) : supplierService.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.suppliers.all })
    },
  })

  const data = suppliersQuery.data?.data ?? []
  const totalItems = suppliersQuery.data?.pagination?.total_items ?? 0
  const totalPages = suppliersQuery.data?.pagination?.total_pages ?? 0

  const changePage = useCallback((next) => setPage(next), [])

  const changeSearch = useCallback((value) => {
    setSearch(value)
    setPage(1)
  }, [])

  const changeStatus = useCallback((value) => {
    setStatusFilter(value)
    setPage(1)
  }, [])

  const clearFilters = useCallback(() => {
    setSearch('')
    setStatusFilter(DEFAULT_STATUS)
    setPage(1)
  }, [])

  const refresh = useCallback(() => {
    setPage(1)
    queryClient.invalidateQueries({ queryKey: queryKeys.suppliers.all })
  }, [queryClient])

  const hasActiveFilters = Boolean(search.trim() || statusFilter !== DEFAULT_STATUS)
  const hasRecords = hasActiveFilters ? true : totalItems > 0 || data.length > 0

  function startCreate() {
    setEditingSupplier(null)
    setOpenForm(true)
  }

  async function saveSupplier(formData) {
    try {
      await saveSupplierMutation.mutateAsync({
        id: editingSupplier?.id,
        payload: cleanSupplier(formData),
      })
      notify.success(
        editingSupplier
          ? 'Proveedor actualizado correctamente'
          : 'Proveedor creado correctamente'
      )
      setOpenForm(false)
      refresh()
    } catch (error) {
      notify.error(error.response?.data?.detail || 'Error al guardar proveedor')
    }
  }

  return {
    data,
    editingSupplier,
    hasActiveFilters,
    hasRecords,
    loading: suppliersQuery.isPending,
    openForm,
    page,
    pageSize: PAGE_SIZE,
    saving: saveSupplierMutation.isPending,
    search,
    statusFilter,
    totalItems,
    totalPages,
    changePage,
    changeSearch,
    changeStatus,
    clearFilters,
    refresh,
    saveSupplier,
    setOpenForm,
    startCreate,
  }
}
