import { useState } from "react"
import { useQuery } from "@tanstack/react-query"

import { bomService } from "@/lib/api/bomService"
import { queryKeys } from "@/lib/query-keys"

import { resolveMissingIngredientsError } from "../dto/production.dto"

/**
 * Estado del modal de alta de producción: receta seleccionada (cacheada por
 * ítem en `queryKeys.items.bom(itemId)`), insumos faltantes y bloqueo del
 * submit.
 */
export function useNewProductionModal({ onSubmit, onClose }) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [selectedItemId, setSelectedItemId] = useState(undefined)
  const [missingIngredients, setMissingIngredients] = useState(null)
  const [submitBlocked, setSubmitBlocked] = useState(false)

  const bomQuery = useQuery({
    queryKey: queryKeys.items.bom(selectedItemId),
    queryFn: () => bomService.getItemBom(selectedItemId),
    enabled: Boolean(selectedItemId),
    retry: false,
  })

  const selectedBom = selectedItemId ? bomQuery.data ?? null : null
  const bomLoading = Boolean(selectedItemId) && bomQuery.isPending

  function clearBlockingState() {
    setMissingIngredients(null)
    setSubmitBlocked(false)
  }

  function handleItemChange(itemId) {
    setSelectedItemId(itemId)
    clearBlockingState()
  }

  function handleClose() {
    setSelectedItemId(undefined)
    clearBlockingState()
    onClose()
  }

  async function handleSubmit(data) {
    setIsSubmitting(true)
    setMissingIngredients(null)
    try {
      if (onSubmit) await onSubmit(data)
    } catch (error) {
      const missing = resolveMissingIngredientsError(
        error,
        "Stock insuficiente para planificar la orden",
      )
      if (missing) {
        setMissingIngredients(missing)
        setSubmitBlocked(true)
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return {
    isSubmitting,
    selectedBom,
    bomLoading,
    missingIngredients,
    submitBlocked,
    handleItemChange,
    handleQuantityChange: clearBlockingState,
    handleDismissMissing: clearBlockingState,
    handleSubmit,
    handleClose,
  }
}

export default useNewProductionModal
