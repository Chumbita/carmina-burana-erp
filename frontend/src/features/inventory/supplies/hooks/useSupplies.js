import { useCallback } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { supplyService } from "../services/supplyService"
import { packagingSupplyService } from "../services/packagingSupplyService"
import { mapItemOptionsToSupplies } from "../dto/supply.dto"
import { queryKeys } from "@/lib/query-keys"

const EMPTY_SUPPLIES = []

const selectSupplies = (options) => mapItemOptionsToSupplies(options)

/**
 * Catálogo de insumos/envases (opciones de ítem mapeadas al shape de la
 * grilla). Comparte cache con `useItems` mediante `queryKeys.items.options()`
 * y expone las mutaciones del feature, que invalidan el catálogo completo.
 */
export function useSupplies() {
  const queryClient = useQueryClient()

  const suppliesQuery = useQuery({
    queryKey: queryKeys.items.options(),
    queryFn: () => supplyService.getOptions(),
    select: selectSupplies,
  })

  const invalidateCatalog = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: queryKeys.supplies.all })
    queryClient.invalidateQueries({ queryKey: queryKeys.items.all })
  }, [queryClient])

  const createMutation = useMutation({
    mutationFn: (supplyData) => supplyService.create(supplyData),
    onSuccess: invalidateCatalog,
  })

  const createPackagingMutation = useMutation({
    mutationFn: (packagingSupplyData) => packagingSupplyService.create(packagingSupplyData),
    onSuccess: invalidateCatalog,
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => supplyService.patch(id, data),
    onSuccess: (updated, { id }) => {
      queryClient.setQueryData(queryKeys.supplies.detail(updated?.id ?? id), updated)
      invalidateCatalog()
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id) => supplyService.delete(id),
    onSuccess: invalidateCatalog,
  })

  // Mantiene la firma previa: recarga el catálogo de opciones.
  const getSupplies = useCallback(
    () => queryClient.invalidateQueries({ queryKey: queryKeys.items.options() }),
    [queryClient]
  )

  return {
    supplies: suppliesQuery.data ?? EMPTY_SUPPLIES,
    loading: suppliesQuery.isPending,
    error: suppliesQuery.error ?? null,
    updating: updateMutation.isPending,
    deleting: deleteMutation.isPending,
    getSupplies,
    createSupply: (supplyData) => createMutation.mutateAsync(supplyData),
    createPackagingSupply: (packagingSupplyData) =>
      createPackagingMutation.mutateAsync(packagingSupplyData),
    updateSupply: (id, data) => updateMutation.mutateAsync({ id, data }),
    deleteSupply: (id) => deleteMutation.mutateAsync(id),
  }
}
