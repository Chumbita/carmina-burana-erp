import { useMutation, useQueryClient } from "@tanstack/react-query"

import { useNotification } from "@/components/shared/notifications/useNotification"
import { supplyService } from "../services/supplyService"
import { queryKeys } from "@/lib/query-keys"

/**
 * Ajuste manual de stock de un lote.
 * Al impactar stock y movimientos, invalida el catálogo de insumos y de ítems.
 */
export function useAdjustLot({ onSuccess } = {}) {
  const notify = useNotification()
  const queryClient = useQueryClient()

  const adjustMutation = useMutation({
    mutationFn: ({ itemId, lotId, new_quantity, reason }) =>
      supplyService.adjustLot(itemId, lotId, { new_quantity, reason }),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.supplies.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.items.all })
      notify.success("Stock ajustado correctamente")
      if (onSuccess) onSuccess(result)
    },
  })

  async function adjustLot(itemId, lotId, { new_quantity, reason }) {
    try {
      return await adjustMutation.mutateAsync({ itemId, lotId, new_quantity, reason })
    } catch (error) {
      notify.error(error.response?.data?.detail || "Error al ajustar stock")
      throw error
    }
  }

  return { adjustLot, saving: adjustMutation.isPending }
}
