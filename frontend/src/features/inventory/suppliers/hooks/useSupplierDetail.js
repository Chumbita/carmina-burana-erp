import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'

import { useNotification } from '@/components/shared/notifications/useNotification'
import { cleanSupplier } from '../dto/supplier.dto'
import { supplierService } from '@/lib/api/supplierService'
import { queryKeys } from '@/lib/query-keys'

export function useSupplierDetail(supplierId) {
  const notify = useNotification()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [auditRefreshKey, setAuditRefreshKey] = useState(0)
  const notifiedErrorRef = useRef(null)

  const supplierQuery = useQuery({
    queryKey: queryKeys.suppliers.detail(supplierId),
    queryFn: () => supplierService.getById(supplierId),
    enabled: Boolean(supplierId),
    // El formulario de detalle se sincroniza con el objeto de la query: evitar
    // refetch en foco (que cambia la identidad del objeto) para no pisar
    // ediciones en curso. Se refresca tras cada mutación.
    refetchOnWindowFocus: false,
  })

  // El error de carga se notifica una sola vez por error observado.
  useEffect(() => {
    const error = supplierQuery.error
    if (!error || error === notifiedErrorRef.current) return
    notifiedErrorRef.current = error
    notify.error(error.response?.data?.detail || 'Error al cargar proveedor')
  }, [notify, supplierQuery.error])

  const updateSupplier = useMutation({
    mutationFn: (data) => supplierService.update(supplierId, cleanSupplier(data)),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.suppliers.detail(supplierId), updated)
      queryClient.invalidateQueries({ queryKey: queryKeys.suppliers.all })
      setAuditRefreshKey((current) => current + 1)
      notify.success('Proveedor actualizado correctamente')
    },
  })

  const removeSupplier = useMutation({
    mutationFn: () => supplierService.delete(supplierId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.suppliers.all })
      notify.success('Proveedor eliminado correctamente')
      navigate('/inventario/proveedores')
    },
  })

  async function saveSupplier(data) {
    try {
      await updateSupplier.mutateAsync(data)
    } catch (err) {
      notify.error(err.response?.data?.detail || 'Error al guardar proveedor')
    }
  }

  async function deleteSupplier() {
    try {
      await removeSupplier.mutateAsync()
    } catch (err) {
      notify.error(err.response?.data?.detail || 'Error al eliminar proveedor')
    }
  }

  return {
    auditRefreshKey,
    deleteSupplier,
    error: supplierQuery.error ?? null,
    loading: supplierQuery.isPending,
    saving: updateSupplier.isPending || removeSupplier.isPending,
    supplier: supplierQuery.data ?? null,
    saveSupplier,
  }
}
