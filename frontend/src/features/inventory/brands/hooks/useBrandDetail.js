import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'

import { useNotification } from '@/components/shared/notifications/useNotification'
import { cleanBrand } from '../dto/brand.dto'
import { brandService } from '@/lib/api/brandService'
import { queryKeys } from '@/lib/query-keys'

export function useBrandDetail(brandId) {
  const navigate = useNavigate()
  const notify = useNotification()
  const queryClient = useQueryClient()
  const [auditRefreshKey, setAuditRefreshKey] = useState(0)
  const notifiedErrorRef = useRef(null)

  const brandQuery = useQuery({
    queryKey: queryKeys.brands.detail(brandId),
    queryFn: () => brandService.getById(brandId),
    enabled: Boolean(brandId),
    // El formulario de detalle se sincroniza con el objeto de la query: evitar
    // refetch en foco (que cambia la identidad del objeto) para no pisar
    // ediciones en curso. Se refresca tras cada mutación.
    refetchOnWindowFocus: false,
  })

  // El error de carga se notifica una sola vez por error observado.
  useEffect(() => {
    const error = brandQuery.error
    if (!error || error === notifiedErrorRef.current) return
    notifiedErrorRef.current = error
    notify.error(error.response?.data?.detail || 'Error al cargar marca')
  }, [brandQuery.error, notify])

  const updateBrand = useMutation({
    mutationFn: (data) => brandService.update(brandId, cleanBrand(data)),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.brands.detail(brandId), updated)
      queryClient.invalidateQueries({ queryKey: queryKeys.brands.all })
      setAuditRefreshKey((current) => current + 1)
      notify.success('Marca actualizada correctamente')
    },
  })

  const removeBrand = useMutation({
    mutationFn: () => brandService.delete(brandId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.brands.all })
      notify.success('Marca eliminada correctamente')
      navigate('/inventario/marcas')
    },
  })

  async function saveBrand(data) {
    try {
      await updateBrand.mutateAsync(data)
    } catch (err) {
      notify.error(err.response?.data?.detail || 'Error al guardar marca')
    }
  }

  async function deleteBrand() {
    try {
      await removeBrand.mutateAsync()
    } catch (err) {
      notify.error(err.response?.data?.detail || 'Error al eliminar marca')
    }
  }

  return {
    auditRefreshKey,
    brand: brandQuery.data ?? null,
    deleteBrand,
    error: brandQuery.error ?? null,
    loading: brandQuery.isPending,
    saveBrand,
    saving: updateBrand.isPending || removeBrand.isPending,
  }
}
