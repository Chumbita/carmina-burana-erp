import { AlertCircle } from "lucide-react"

import { BomComponentsEditor } from "./BomComponentsEditor"
import { BomDetailPerformanceField } from "./BomDetailPerformanceField"

/**
 * Contenido central del detalle de fórmula (rendimiento + componentes).
 */
export function BomDetailContent({
  bom,
  editMode,
  editError,
  control,
  fields,
  items,
  selectedComponentIds,
  isLineNew,
  isSaving,
  isDirty,
  isValid,
  handleAddLine,
  handleRemoveLine,
  startEditing,
  handleCancel,
  setValue,
}) {
  return (
    <div className="flex flex-col h-full gap-6">
      {editMode && editError && (
        <div className="flex items-start gap-2 rounded-md border border-destructive/20 bg-destructive/5 px-3 py-2.5 text-sm text-destructive">
          <AlertCircle className="size-4 shrink-0 mt-0.5" />
          <span>
            {typeof editError === "string"
              ? editError
              : (editError?.message ?? "Error desconocido")}
          </span>
        </div>
      )}

      <BomDetailPerformanceField bom={bom} editMode={editMode} control={control} />

      <BomComponentsEditor
        bom={bom}
        editMode={editMode}
        control={control}
        fields={fields}
        items={items}
        selectedComponentIds={selectedComponentIds}
        isLineNew={isLineNew}
        isSaving={isSaving}
        isDirty={isDirty}
        isValid={isValid}
        onAddLine={handleAddLine}
        onRemoveLine={handleRemoveLine}
        onEdit={startEditing}
        onCancel={handleCancel}
        setValue={setValue}
      />
    </div>
  )
}

export default BomDetailContent
