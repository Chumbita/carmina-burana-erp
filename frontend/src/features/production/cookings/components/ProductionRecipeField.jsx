import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/InputGroup"
import { formatDecimal } from "@/lib/utils/formatters"

/**
 * Campo de solo lectura que refleja la receta activa del producto seleccionado.
 */
export function ProductionRecipeField({ isItemSelected, selectedBom, bomLoading }) {
  return (
    <div className="flex flex-col gap-1 h-full justify-end">
      <label className="text-xs font-medium text-neutral-600 dark:text-muted-foreground">
        Receta
      </label>

      {bomLoading ? (
        <InputGroup className="bg-neutral-50 border-neutral-200">
          <InputGroupInput
            disabled
            placeholder="Cargando receta..."
            className="text-xs italic text-neutral-400"
          />
        </InputGroup>
      ) : selectedBom ? (
        <InputGroup className="bg-emerald-50/60 border-emerald-200">
          <InputGroupInput
            disabled
            value={`Versión ${selectedBom.version || 1}`}
            className="text-xs text-emerald-800 font-medium"
          />
          <InputGroupAddon
            align="inline-end"
            className="pr-3 text-[11px] text-neutral-500 font-normal"
          >
            Base: {formatDecimal(selectedBom.quantity)} {selectedBom.uom || ""}
          </InputGroupAddon>
        </InputGroup>
      ) : isItemSelected ? (
        <InputGroup className="bg-red-50 border-red-200">
          <InputGroupInput
            disabled
            value="⚠️ Este producto no tiene receta activa"
            className="text-xs text-red-600 font-medium"
          />
        </InputGroup>
      ) : (
        <InputGroup className="bg-neutral-50 border-neutral-200/80">
          <InputGroupInput
            disabled
            value="Automática por producto"
            className="text-xs italic text-neutral-400"
          />
        </InputGroup>
      )}
    </div>
  )
}

export default ProductionRecipeField
