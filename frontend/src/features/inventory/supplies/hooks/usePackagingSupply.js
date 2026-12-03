import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { packagingSupplyService } from "../services/packagingSupplyService"
import { queryKeys } from "@/lib/query-keys"

/**
 * Detalle de un envase.
 * `refetchOnWindowFocus: false` evita pisar ediciones sin guardar del
 * formulario; las mutaciones actualizan el cache del detalle y el catálogo.
 */
export function usePackagingSupply(id) {
  const queryClient = useQueryClient()

  const packagingSupplyQuery = useQuery({
    queryKey: queryKeys.supplies.detail(id),
    queryFn: () => packagingSupplyService.getById(id),
    enabled: Boolean(id),
    refetchOnWindowFocus: false,
  })

  const updateMutation = useMutation({
    mutationFn: (data) => packagingSupplyService.patch(id, data),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.supplies.detail(updated?.id ?? id), updated)
      queryClient.invalidateQueries({ queryKey: queryKeys.supplies.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.items.all })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: () => packagingSupplyService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.supplies.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.items.all })
    },
  })

  return {
    packagingSupply: packagingSupplyQuery.data ?? null,
    loading: packagingSupplyQuery.isPending,
    error: packagingSupplyQuery.error ?? null,
    updatePackagingSupply: (data) => updateMutation.mutateAsync(data),
    deleteSupply: () => deleteMutation.mutateAsync(),
    deleting: deleteMutation.isPending,
    refetch: packagingSupplyQuery.refetch,
  }
}
