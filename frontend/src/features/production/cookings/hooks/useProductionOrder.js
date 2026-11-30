import { useCallback } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"

import { queryKeys } from "@/lib/query-keys"
import { productionService } from "../services/productionService"

/**
 * Detalle de una orden de producción.
 * `refetchOnWindowFocus: false` evita pisar la planificación en curso
 * (cantidad/fecha editables en la página de detalle).
 * `updateOrder` aplica un patch optimista al cache del detalle.
 */
export function useProductionOrder(orderId) {
  const queryClient = useQueryClient()

  const orderQuery = useQuery({
    queryKey: queryKeys.cookings.detail(orderId),
    queryFn: () => productionService.getById(orderId),
    enabled: Boolean(orderId),
    refetchOnWindowFocus: false,
  })

  // Mantiene la firma previa: devuelve una promise que recarga el detalle.
  const refetch = orderQuery.refetch

  const updateOrder = useCallback(
    (patch) => {
      queryClient.setQueryData(queryKeys.cookings.detail(orderId), (prev) =>
        prev ? { ...prev, ...patch } : prev,
      )
    },
    [queryClient, orderId],
  )

  return {
    order: orderQuery.data ?? null,
    loading: orderQuery.isPending,
    error: orderQuery.error ?? null,
    refetch,
    updateOrder,
  }
}

export default useProductionOrder
