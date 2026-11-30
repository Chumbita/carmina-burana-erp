import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { supplyService } from "../services/supplyService"
import { queryKeys } from "@/lib/query-keys"

/**
 * Detalle de un insumo de producción.
 * `refetchOnWindowFocus: false` evita pisar ediciones sin guardar del
 * formulario; las mutaciones actualizan el cache del detalle y el catálogo.
 */
export function useSupply(id) {
  const queryClient = useQueryClient()

  const supplyQuery = useQuery({
    queryKey: queryKeys.supplies.detail(id),
    queryFn: () => supplyService.getById(id),
    enabled: Boolean(id),
    refetchOnWindowFocus: false,
  })

  const updateMutation = useMutation({
    mutationFn: (data) => supplyService.patch(id, data),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.supplies.detail(updated?.id ?? id), updated)
      queryClient.invalidateQueries({ queryKey: queryKeys.supplies.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.items.all })
    },
  })

  return {
    supply: supplyQuery.data ?? null,
    loading: supplyQuery.isPending,
    error: supplyQuery.error ?? null,
    updateSupply: (data) => updateMutation.mutateAsync(data),
    refetch: supplyQuery.refetch,
  }
}
