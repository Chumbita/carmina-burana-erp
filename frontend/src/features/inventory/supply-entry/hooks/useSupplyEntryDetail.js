import { useCallback, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { supplyEntryService } from '../services/supplyEntryService'
import { annulmentSchema } from '../schemas/supplyEntry.schema'
import { normalizeEntry } from '../dto/supplyEntry.dto'
import { queryKeys } from '@/lib/query-keys'

const LOAD_ERROR_FALLBACK = 'Error al cargar el abastecimiento'
const ANNUL_ERROR_FALLBACK = 'Error al anular el abastecimiento'

function resolveErrorMessage(error, fallback) {
  return error?.response?.data?.detail || error?.message || fallback
}

/**
 * Detalle de un ingreso de insumos: consulta del recurso y anulación.
 * `refetchOnWindowFocus: false` evita refrescar por detrás del diálogo de
 * anulación; la mutación invalida detalle, stock e ítems.
 * @param {string} entryId - ID of the entry to load
 */
export function useSupplyEntryDetail(entryId) {
  const queryClient = useQueryClient()
  const [showAnnulDialog, setShowAnnulDialog] = useState(false)
  const [annulError, setAnnulError] = useState(null)

  // Annulment form
  const {
    register: registerAnnulment,
    handleSubmit: handleAnnulmentSubmit,
    reset: resetAnnulment,
    formState: { isValid: isAnnulmentValid },
  } = useForm({
    resolver: zodResolver(annulmentSchema),
    defaultValues: {
      reason: '',
    },
  })

  const entryQuery = useQuery({
    queryKey: queryKeys.supplyEntries.detail(entryId),
    queryFn: () => supplyEntryService.getById(entryId),
    enabled: Boolean(entryId),
    refetchOnWindowFocus: false,
    select: normalizeEntry,
  })

  const annulMutation = useMutation({
    mutationFn: (reason) => supplyEntryService.cancel(entryId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.supplyEntries.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.supplies.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.items.all })
    },
  })

  const { mutateAsync: annulEntry } = annulMutation
  const { refetch: refetchEntry } = entryQuery

  const entry = entryQuery.data ?? null

  // Check if annulment is allowed
  // Sin límite temporal: se puede anular mientras los lotes no hayan sido consumidos
  // El backend valida el consumo real; el frontend solo bloquea si ya está anulada
  const canAnnul = useMemo(() => {
    if (!entry) return false
    return entry.status === 'active'
  }, [entry])

  // Handle annulment
  const handleAnnul = useCallback(async (data) => {
    if (!entryId) return

    setAnnulError(null)

    try {
      await annulEntry(data.reason)
      setShowAnnulDialog(false)
      resetAnnulment()
    } catch (err) {
      console.error('Error annulling entry:', err)
      setAnnulError(resolveErrorMessage(err, ANNUL_ERROR_FALLBACK))
    }
  }, [entryId, annulEntry, resetAnnulment])

  // Export functionality
  const handleExport = useCallback(() => {
    console.log('Exporting entry:', entryId)
    // TODO: Implement export functionality
  }, [entryId])

  // Print functionality
  const handlePrint = useCallback(() => {
    window.print()
  }, [])

  // Navigate to batch
  const handleNavigateToBatch = useCallback((batchId) => {
    console.log('Navigate to batch:', batchId)
    // TODO: Navigate to batch detail
  }, [])

  const loadEntryDetail = useCallback(() => refetchEntry(), [refetchEntry])

  const loadError = entryQuery.error
    ? resolveErrorMessage(entryQuery.error, LOAD_ERROR_FALLBACK)
    : null

  return {
    // State
    loading: Boolean(entryId) && entryQuery.isPending,
    error: loadError ?? annulError,
    entry,
    showAnnulDialog,
    annulling: annulMutation.isPending,

    // Computed values
    canAnnul,
    isAnnulmentValid,

    // Form
    registerAnnulment,
    handleAnnulmentSubmit,

    // Actions
    setShowAnnulDialog,
    handleAnnul,
    handleExport,
    handlePrint,
    handleNavigateToBatch,
    loadEntryDetail,
  }
}
