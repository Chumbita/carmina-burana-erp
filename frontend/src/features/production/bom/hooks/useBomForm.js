import { useState, useCallback } from 'react'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'

import { createBomSchema } from '../schemas/bom.schema'
import { useItems, useManufacturableItems } from '@/hooks/useItems'
import { DEFAULT_BOM_LINE, buildBomPayload, extractBomErrorMessage } from '../dto/bom.dto'

function getDefaultValidFrom() {
  const now = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`
}

const DEFAULT_VALUES = {
  parent_item_id: 0,
  quantity: 1,
  uom_id: 0,
  valid_from: getDefaultValidFrom(),
  lines: [{ ...DEFAULT_BOM_LINE }],
}

export function useBomForm(onSubmit) {
  const [error, setError] = useState(null)

  const { items, loading: itemsLoading } = useItems()
  const {
    manufacturableItems: availableItems,
    loading: manufacturableLoading,
    refetch: refetchManufacturableItems,
  } = useManufacturableItems()

  const manufacturableItems = availableItems.filter(
    (item) => !item.has_active_bom
  )

  const {
    handleSubmit,
    control,
    setValue,
    reset,
    formState: { isDirty, isValid },
  } = useForm({
    resolver: zodResolver(createBomSchema),
    defaultValues: DEFAULT_VALUES,
    mode: 'onChange',
  })

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'lines',
  })

  const handleAddLine = useCallback(() => {
    append({ ...DEFAULT_BOM_LINE })
  }, [append])

  const handleRemoveLine = useCallback((index) => {
    if (fields.length > 1) {
      remove(index)
    }
  }, [fields.length, remove])

  const handleFormSubmit = useCallback(async (data) => {
    setError(null)

    try {
      await onSubmit(buildBomPayload(data))
      reset()
    } catch (err) {
      setError(extractBomErrorMessage(err, 'Error al crear la fórmula'))
    }
  }, [onSubmit, reset])

  return {
    control,
    fields,
    isDirty,
    isValid,
    error,
    items,
    itemsLoading,
    manufacturableItems,
    manufacturableLoading,
    handleAddLine,
    handleRemoveLine,
    handleFormSubmit,
    handleSubmit,
    setValue,
    refetchManufacturableItems,
  }
}
