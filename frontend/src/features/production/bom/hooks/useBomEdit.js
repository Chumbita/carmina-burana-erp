import { useCallback, useMemo, useState } from 'react'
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
  const queryClient = useQueryClient()
  const { items, loading: itemsLoading } = useItems()

  // Los valores del formulario se derivan de la fórmula: cuando cambia la
  // entidad (carga inicial o nueva versión) RHF reinicia el formulario.
  const formValues = useMemo(
    () => (bom ? toBomEditFormValues(bom) : undefined),
    [bom],
  )

  const {
    handleSubmit,
    control,
    setValue,
    reset,
    formState: { isDirty, isValid },
  } = useForm({
    resolver: zodResolver(createBomSchema),
    values: formValues,
    mode: 'onChange',
  })

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'lines',
  })

  const handleAddLine = useCallback(() => {
    append({ ...DEFAULT_BOM_LINE, isNew: true })
  }, [append])

  const handleRemoveLine = useCallback(
    (index) => {
      if (fields.length > 1) {
        remove(index)
      }
    },
    [fields.length, remove],
  )

  // Las líneas agregadas quedan marcadas en el propio valor de la línea; al
  // reiniciarse el formulario las líneas de la fórmula no traen la marca.
  const isLineNew = useCallback(
    (index) => Boolean(fields[index]?.isNew),
    [fields],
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
