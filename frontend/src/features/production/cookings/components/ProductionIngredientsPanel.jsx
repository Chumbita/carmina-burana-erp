import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/Table"
import { formatDecimal } from "@/lib/utils/formatters"

/**
 * Columna derecha del formulario: insumos requeridos según la receta escalada.
 */
export function ProductionIngredientsPanel({
  isItemSelected,
  bomLoading,
  selectedBom,
  selectedBomLines = [],
}) {
  return (
    <div className="border border-neutral-200 rounded-lg p-3.5 bg-white shadow-sm flex flex-col h-full overflow-hidden dark:border-border dark:bg-card">
      <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400 mb-2">
        Lista de insumos
      </h3>
      <div className="flex-1 overflow-y-auto pr-0.5">
        {bomLoading ? (
          <div className="h-full min-h-[160px] flex items-center justify-center text-xs text-neutral-400 border border-dashed border-neutral-200 rounded-md bg-neutral-50/50">
            Buscando insumos de la receta...
          </div>
        ) : !isItemSelected ? (
          <div className="h-full min-h-[160px] flex items-center justify-center text-xs text-neutral-400 border border-dashed border-neutral-200 rounded-md bg-neutral-50/50">
            Esperando producto...
          </div>
        ) : !selectedBom ? (
          <div className="h-full min-h-[160px] flex items-center justify-center text-xs text-red-500 font-medium border border-dashed border-red-200 rounded-md bg-red-50/30 p-4 text-center">
            No se pueden cargar insumos porque el producto no cuenta con una receta registrada.
          </div>
        ) : selectedBomLines.length === 0 ? (
          <div className="p-4 text-xs text-center text-neutral-400">
            Esta receta no contiene insumos.
          </div>
        ) : (
          <Table>
            <TableHeader className="bg-neutral-50 sticky top-0 z-10">
              <TableRow className="hover:bg-transparent border-b border-neutral-200 dark:border-border">
                <TableHead className="h-6 text-[10px] uppercase font-bold p-1 text-neutral-500">
                  Insumo
                </TableHead>
                <TableHead className="h-6 text-[10px] uppercase font-bold text-right p-1 text-neutral-500">
                  Cant.
                </TableHead>
                <TableHead className="h-6 text-[10px] uppercase font-bold text-right p-1 text-neutral-500">
                  Unidad
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {selectedBomLines.map((line, index) => (
                <TableRow
                  key={line.id || index}
                  className="border-b border-neutral-100 hover:bg-neutral-50/80 dark:border-border"
                >
                  <TableCell className="p-1 py-1.5 text-xs truncate max-w-[120px] font-medium">
                    {line.name || `#${line.component_item_id}`}
                  </TableCell>
                  <TableCell className="p-1 py-1.5 text-xs text-right font-medium">
                    {formatDecimal(line.quantity, 6)}
                  </TableCell>
                  <TableCell className="p-1 py-1.5 text-xs text-right text-neutral-400">
                    {line.uom ?? "-"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  )
}

export default ProductionIngredientsPanel
