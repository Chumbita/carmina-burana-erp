import { Save } from "lucide-react"

import { Button } from "@/components/ui/Button"
import { Spinner } from "@/components/ui/Spinner"

import { useProductionForm } from "../hooks/useProductionForm"
import { ProductionIngredientsPanel } from "./ProductionIngredientsPanel"
import { ProductionItemSelectField } from "./ProductionItemSelectField"
import { ProductionPlanningFields } from "./ProductionPlanningFields"
import { ProductionRecipeField } from "./ProductionRecipeField"

/**
 * Contenedor del formulario de producción.
 * El estado vive en `useProductionForm`; la presentación en subcomponentes puros.
 */
export function ProductionForm({
  defaultValues,
  onSubmit,
  onCancel,
  submitLabel = "Crear",
  cancelLabel = "Cancelar",
  isSubmitting = false,
  submitBlocked = false,
  manufacturableItems = [],
  optionsLoading = false,
  selectedBom = null,
  bomLoading = false,
  onItemChange,
  beforeFooter = null,
  onQuantityChange,
}) {
  const {
    control,
    errors,
    isItemSelected,
    selectedBomLines,
    hasValidRecipe,
    isDirty,
    isValid,
    isDateSelected,
    handleItemChange,
    submitHandler,
  } = useProductionForm({
    defaultValues,
    onSubmit,
    selectedBom,
    bomLoading,
    onItemChange,
    onQuantityChange,
  })

  return (
    <form
      onSubmit={submitHandler}
      className="space-y-4 text-neutral-800 dark:text-foreground"
    >
      {/* Grid Principal */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
        <div className="md:col-span-2 space-y-4 flex flex-col justify-between">
          {/* Bloque 1: Datos principales */}
          <div className="space-y-3 border border-neutral-200 rounded-lg p-3.5 bg-white shadow-sm dark:border-border dark:bg-card">
            <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400">
              Datos principales
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-stretch">
              <ProductionItemSelectField
                control={control}
                manufacturableItems={manufacturableItems}
                optionsLoading={optionsLoading}
                onItemChange={handleItemChange}
              />

              <ProductionRecipeField
                isItemSelected={isItemSelected}
                selectedBom={selectedBom}
                bomLoading={bomLoading}
              />
            </div>
          </div>

          {/* Bloque 2: Planificación */}
          <ProductionPlanningFields
            control={control}
            errors={errors}
            hasValidRecipe={hasValidRecipe}
            selectedBom={selectedBom}
            onQuantityChange={onQuantityChange}
          />
        </div>

        {/* COLUMNA DERECHA: Lista de Insumos */}
        <ProductionIngredientsPanel
          isItemSelected={isItemSelected}
          bomLoading={bomLoading}
          selectedBom={selectedBom}
          selectedBomLines={selectedBomLines}
        />
      </div>

      {beforeFooter}

      {/* Footer del Formulario */}
      <div className="flex justify-end gap-2 pt-3 border-t border-neutral-100 dark:border-border">
        {onCancel && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="cursor-pointer"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            {cancelLabel}
          </Button>
        )}
        <Button
          size="sm"
          type="submit"
          className="cursor-pointer"
          disabled={
            isSubmitting ||
            !hasValidRecipe ||
            submitBlocked ||
            !isDirty ||
            !isValid ||
            !isDateSelected
          }
        >
          {isSubmitting ? (
            <>
              <Spinner data-icon="inline-start" />
              Creando…
            </>
          ) : (
            <>
              <Save data-icon="inline-start" />
              {submitLabel}
            </>
          )}
        </Button>
      </div>
    </form>
  )
}

export default ProductionForm
