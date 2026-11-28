import { useEffect, useState } from "react"

import { bomService } from "../services/bomService"
import { resolveMissingIngredientsError } from "../dto/production.dto"

/**
 * Estado del modal de alta de producción: receta seleccionada, insumos
 * faltantes y bloqueo del submit.
 */
export function useNewProductionModal({ onSubmit, onClose }) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [selectedItemId, setSelectedItemId] = useState(undefined)
  const [selectedBom, setSelectedBom] = useState(null)
  const [bomLoading, setBomLoading] = useState(false)
  const [missingIngredients, setMissingIngredients] = useState(null)
  const [submitBlocked, setSubmitBlocked] = useState(false)

  useEffect(() => {
    if (!selectedItemId) {
      setSelectedBom(null)
      return
    }

    async function fetchBom() {
      try {
        setBomLoading(true)
        const bomData = await bomService.getItemBom(selectedItemId)
        setSelectedBom(bomData)
      } catch (error) {
        console.error(`Error al traer la BOM para el item ${selectedItemId}:`, error)
        setSelectedBom(null)
      } finally {
        setBomLoading(false)
      }
    }

    fetchBom()
  }, [selectedItemId])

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
    setSelectedBom(null)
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
