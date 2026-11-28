import { useMemo, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { useWatch } from "react-hook-form"

import { useNotification } from "@/components/shared/notifications/useNotification"

import { useBom } from "./useBom"
import { useBomEdit } from "./useBomEdit"

/**
 * Estado y acciones de la página de detalle de fórmula.
 * La página queda como mero compositor de layout.
 */
export function useBomDetailPage() {
  const { bomId } = useParams()
  const navigate = useNavigate()
  const notify = useNotification()

  const { bom, loading, error } = useBom(bomId)

  const [editMode, setEditMode] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [auditRefreshKey, setAuditRefreshKey] = useState(0)

  const {
    control,
    fields,
    isDirty,
    isValid,
    error: editError,
    items,
    isLineNew,
    handleAddLine,
    handleRemoveLine,
    handleSubmit,
    handleSave,
    setValue,
    reset,
  } = useBomEdit(bom)

  const watchedLines = useWatch({ control, name: "lines" })
  const selectedComponentIds = useMemo(() => {
    const ids = (watchedLines ?? []).map((l) => l.component_item_id).filter((id) => id > 0)
    return new Set(ids)
  }, [watchedLines])

  async function handleSaveSubmit(data) {
    setIsSaving(true)
    const result = await handleSave(data)
    setIsSaving(false)
    if (result.success) {
      setEditMode(false)
      setAuditRefreshKey((key) => key + 1)
      notify.success("Fórmula actualizada exitosamente")
      navigate(`/produccion/bom/${result.newId}`, { replace: true })
    }
  }

  function handleCancel() {
    setEditMode(false)
    reset()
  }

  function startEditing() {
    setEditMode(true)
  }

  return {
    bom,
    loading,
    error,
    editMode,
    isSaving,
    auditRefreshKey,
    control,
    fields,
    isDirty,
    isValid,
    editError,
    items,
    isLineNew,
    selectedComponentIds,
    handleAddLine,
    handleRemoveLine,
    handleSubmit,
    handleSaveSubmit,
    handleCancel,
    startEditing,
    setValue,
  }
}

export default useBomDetailPage
