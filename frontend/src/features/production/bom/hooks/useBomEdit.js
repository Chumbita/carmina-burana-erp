import { useState, useEffect, useCallback, useRef } from 'react'
import { useForm, useFieldArray } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createBomSchema } from '../schemas/bom.schema'
import { useItems } from '@/hooks/useItems'
import { bomService } from "@/lib/api/bomService"
import { queryKeys } from '@/lib/query-keys'
import {
  DEFAULT_BOM_LINE,
  buildBomPayload,
  extractBomErrorMessage,
  toBomEditFormValues,
} from '../dto/bom.dto'

export function useBomEdit(bom) {
  const [error, setError] = useState(null)
  const newLinesRef = useRef(new Set())
  const [newLineVersion, setNewLineVersion] = useState(0)
  const queryClient = useQueryClient()
  const { items, loading: itemsLoading } = useItems()

  const {
    handleSubmit,
    control,
    setValue,
    reset,
    formState: { isDirty, isValid },
  } = useForm({
    resolver: zodResolver(createBomSchema),
    mode: 'onChange',
  })

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'lines',
  })

  useEffect(() => {
    if (bom) {
      newLinesRef.current = new Set()
      reset(toBomEditFormValues(bom))
    }
  }, [bom, reset])

  const handleAddLine = useCallback(() => {
    append({ ...DEFAULT_BOM_LINE })
    newLinesRef.current.add(fields.length)
    setNewLineVersion((v) => v + 1)
  }, [append, fields.length])

  const handleRemoveLine = useCallback(
    (index) => {
      if (fields.length > 1) {
        remove(index)
        const next = new Set()
        for (const i of newLinesRef.current) {
          if (i < index) next.add(i)
          else if (i > index) next.add(i - 1)
        }
        newLinesRef.current = next
        setNewLineVersion((v) => v + 1)
      }
    },
    [fields.length, remove],
  )

  const isLineNew = useCallback(
    (index) => newLinesRef.current.has(index),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [newLineVersion],
  )

  // Guardar una edición crea una nueva versión de la fórmula: invalida el
  // listado de BOMs (cambia la versión activa) y el catálogo de ítems.
  const saveBom = useMutation({
    mutationFn: (data) =>
      bomService.create(buildBomPayload(data, { includeValidFrom: false })),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.boms.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys.items.all }),
      ]).catch(() => {}),
  })

  const handleSave = useCallback(
    async (data) => {
      setError(null)
      try {
        const response = await saveBom.mutateAsync(data)
        return { success: true, newId: response.id }
      } catch (err) {
        setError(extractBomErrorMessage(err))
        return { success: false }
      }
    },
    [saveBom],
  )

  return {
    control,
    fields,
    isDirty,
    isValid,
    error,
    items,
    itemsLoading,
    isLineNew,
    handleAddLine,
    handleRemoveLine,
    handleSubmit,
    handleSave,
    setValue,
    reset,
  }
}
