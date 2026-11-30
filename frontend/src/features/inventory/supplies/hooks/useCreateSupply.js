import { useMutation, useQueryClient } from "@tanstack/react-query"

import { useNotification } from "@/components/shared/notifications/useNotification"
import { supplyService } from "../services/supplyService"
import { packagingSupplyService } from "../services/packagingSupplyService"
import { buildPackagingSupplyPayload, buildSupplyPayload } from "../dto/supply.dto"
import { queryKeys } from "@/lib/query-keys"

/**
 * Alta de insumos/envases desde la grilla.
 * Traduce el formulario a payload, crea el registro e invalida el catálogo
 * (insumos + ítems) de forma declarativa.
 */
export function useCreateSupply({ onCreated, onHighlight } = {}) {
  const notify = useNotification()
  const queryClient = useQueryClient()

  const createMutation = useMutation({
    mutationFn: (formData) =>
      formData.item_type === "PACKAGING_SUPPLY"
        ? packagingSupplyService.create(buildPackagingSupplyPayload(formData))
        : supplyService.create(buildSupplyPayload(formData)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.supplies.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.items.all })
    },
  })

  async function createItem(formData) {
    const isPackaging = formData.item_type === "PACKAGING_SUPPLY"

    try {
      const created = await createMutation.mutateAsync(formData)

      if (onCreated) onCreated(created)

      notify.success(
        `${isPackaging ? "Envase" : "Insumo"} "${created.name}" creado exitosamente`,
        { onClick: () => onHighlight?.(created.id) }
      )
    } catch (error) {
      notify.error(`Error al crear el insumo: ${error.message || "Error desconocido"}`)
    }
  }

  return { createItem }
}
