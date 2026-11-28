import { Pencil, Plus, Save } from "lucide-react"

import { Button } from "@/components/ui/Button"
import { Spinner } from "@/components/ui/Spinner"

import { BomEditableLineRow } from "./BomEditableLineRow"
import { BomReadOnlyLineRow } from "./BomReadOnlyLineRow"

/**
 * Bloque de componentes de la fórmula: misma tabla en lectura y edición,
 * solo cambia el contenido de las celdas y la acción disponible.
 */
export function BomComponentsEditor({
  bom,
  editMode,
  control,
  fields,
  items,
  selectedComponentIds,
  isLineNew,
  isSaving,
  isDirty,
  isValid,
  onAddLine,
  onRemoveLine,
  onEdit,
  onCancel,
  setValue,
}) {
  const hasLines = editMode ? fields.length > 0 : (bom?.lines?.length ?? 0) > 0

  return (
    <div className="flex-1 flex flex-col min-h-0 gap-3">
      <div className="flex items-center justify-between">
        <div className="flex items-baseline gap-2">
          <h3 className="text-sm font-semibold">Componentes</h3>
        </div>
        {editMode ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onAddLine}
            className="h-8 text-sm cursor-pointer"
          >
            <Plus className="size-4" data-icon="inline-start" />
            Agregar
          </Button>
        ) : (
          bom?.is_active === true && (
            <Button
              variant="outline"
              size="sm"
              onClick={onEdit}
              className="h-8 text-sm cursor-pointer"
            >
              <Pencil className="size-4" data-icon="inline-start" />
              Editar
            </Button>
          )
        )}
      </div>

      <div className="flex-1 overflow-auto -mx-1 px-1">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-muted-foreground">
              <th className="pb-2 text-center text-xs font-medium w-12">Nro</th>
              <th className="pb-2 text-left text-xs font-medium">Componente</th>
              <th className="pb-2 text-left text-xs font-medium w-36">Cantidad</th>
              <th className="pb-2 w-9" />
            </tr>
          </thead>
          <tbody>
            {editMode
              ? fields.map((field, index) => (
                  <BomEditableLineRow
                    key={field.id}
                    index={index}
                    control={control}
                    items={items}
                    selectedComponentIds={selectedComponentIds}
                    isNew={isLineNew(index)}
                    onRemove={onRemoveLine}
                    setValue={setValue}
                  />
                ))
              : (bom?.lines || []).map((line, index) => (
                  <BomReadOnlyLineRow key={line.id || index} line={line} index={index} />
                ))}
          </tbody>
        </table>

        {!hasLines && (
          <div className="py-10 text-center border border-dashed rounded-md mt-3">
            <p className="text-sm text-muted-foreground">
              {editMode ? "Sin componentes" : "Sin componentes en esta fórmula"}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {editMode
                ? "Agregá insumos para componer la receta"
                : bom?.is_active === true
                  ? "Editá la receta para agregar insumos"
                  : ""}
            </p>
          </div>
        )}
      </div>

      {/* Footer — solo en edición, con mismas métricas que el header para no romper el ritmo */}
      {editMode && (
        <div className="flex items-center justify-end border-t pt-3 mt-auto">
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="cursor-pointer"
              onClick={onCancel}
              disabled={isSaving}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={!isDirty || isSaving || !isValid}
              className="h-8 cursor-pointer"
            >
              {isSaving ? (
                <>
                  <Spinner data-icon="inline-start" />
                  Guardando…
                </>
              ) : (
                <>
                  <Save className="size-4" data-icon="inline-start" />
                  Guardar
                </>
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

export default BomComponentsEditor
