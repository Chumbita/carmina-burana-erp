import { useCallback } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { supplierService } from '@/lib/api/supplierService'
import { queryKeys } from '@/lib/query-keys'

const EMPTY_SUPPLIERS = []

/**
 * Catálogo de proveedores para los selectores del ingreso de insumos.
 * Comparte cache con la feature `suppliers` mediante `queryKeys.suppliers.options()`;
 * el alta rápida invalida el namespace completo para refrescar ambas vistas.
 */
export function useSuppliers() {
  const queryClient = useQueryClient()

  const suppliersQuery = useQuery({
    queryKey: queryKeys.suppliers.options(),
    queryFn: () => supplierService.getOptions(),
  })

  const createMutation = useMutation({
    mutationFn: (data) => supplierService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.suppliers.all })
    },
  })

  // Conserva la firma previa: recarga el catálogo de opciones.
  const getSuppliers = useCallback(
    () => queryClient.invalidateQueries({ queryKey: queryKeys.suppliers.options() }),
    [queryClient]
  )

  return {
    suppliers: suppliersQuery.data ?? EMPTY_SUPPLIERS,
    loading: suppliersQuery.isPending,
    error: suppliersQuery.error ?? null,
    getSuppliers,
    createSupplier: (data) => createMutation.mutateAsync(data),
  }
}
