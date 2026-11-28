import { useMemo } from "react"
import { useWatch } from "react-hook-form"
import { Save } from "lucide-react"

import { Button } from "@/components/ui/Button"
import { Spinner } from "@/components/ui/Spinner"

import { BomComponentsTable } from "./BomComponentsTable"
import { BomFormGeneralFields } from "./BomFormGeneralFields"

/**
 * Contenedor del formulario de fórmula.
 * El estado vive en `useBomForm`; este componente solo compone presentación.
 */
export function BomForm({ formHook, onCancel, isSubmitting = false }) {
  const {
    control,
    fields,
    isDirty,
    isValid,
    error,
    items,
    manufacturableItems,
    manufacturableLoading,
    handleAddLine,
    handleRemoveLine,
    handleFormSubmit,
    handleSubmit,
    setValue,
  } = formHook

  const watchedParentItemId = useWatch({ control, name: "parent_item_id" })
  const parentItemSelected = manufacturableItems.find((i) => i.id === watchedParentItemId)

  const watchedLines = useWatch({ control, name: "lines" })
  const selectedComponentIds = useMemo(() => {
    const ids = (watchedLines ?? []).map((l) => l.component_item_id).filter((id) => id > 0)
    return new Set(ids)
  }, [watchedLines])

  return (
    <div className="flex flex-col gap-5">
      {/* Error */}
      {error && (
        <div className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {typeof error === "string" ? error : (error?.message ?? "Error desconocido")}
        </div>
      )}

      <form onSubmit={handleSubmit(handleFormSubmit)} className="flex flex-col gap-5">
        <BomFormGeneralFields
          control={control}
          manufacturableItems={manufacturableItems}
          manufacturableLoading={manufacturableLoading}
          parentItemSelected={parentItemSelected}
          setValue={setValue}
        />

        <BomComponentsTable
          control={control}
          fields={fields}
          items={items}
          selectedComponentIds={selectedComponentIds}
          onAddLine={handleAddLine}
          onRemoveLine={handleRemoveLine}
          setValue={setValue}
        />

        {/* ── Footer: resumen + acciones ────────────────────────── */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="flex items-baseline gap-2">
            <span className="text-xs text-muted-foreground">
              {fields.length} componente{fields.length !== 1 ? "s" : ""}
            </span>
          </div>

          <div className="flex gap-2 justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="cursor-pointer"
              onClick={onCancel}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>

            <Button
              type="submit"
              size="sm"
              disabled={!isDirty || !isValid || isSubmitting}
              className="cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Spinner data-icon="inline-start" />
                  Guardando…
                </>
              ) : (
                <>
                  <Save data-icon="inline-start" />
                  Guardar fórmula
                </>
              )}
            </Button>
          </div>
        </div>
      </form>
    </div>
  )
}

export default BomForm
