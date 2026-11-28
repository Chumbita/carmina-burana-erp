import { Plus } from "lucide-react"

import { Button } from "@/components/ui/Button"
import { Card } from "@/components/ui/Card"

import { BomLineRow } from "./BomLineRow"

/**
 * Presentación pura de la tabla de componentes del formulario de fórmula.
 */
export function BomComponentsTable({
  control,
  fields,
  items,
  selectedComponentIds,
  onAddLine,
  onRemoveLine,
  setValue,
}) {
  return (
    <Card className="py-0">
      <div className="p-6 flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
              Componentes y cantidades
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Añada la lista completa de materias primas o insumos requeridos con sus respectivas
              proporciones para fabricar la cantidad base definida en la sección anterior.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onAddLine}
            className="cursor-pointer"
          >
            <Plus data-icon="inline-start " />
            Agregar
          </Button>
        </div>

        <div className="-mx-5 overflow-x-auto px-5">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="pb-2 pt-1 pr-3 text-left text-xs font-medium text-muted-foreground w-10">
                  Nro
                </th>
                <th className="pb-2 pt-1 pr-3 text-left text-xs font-medium text-muted-foreground">
                  Insumo <span className="text-destructive"> *</span>
                </th>
                <th className="pb-2 pt-1 pr-3 text-left text-xs font-medium text-muted-foreground w-44">
                  Cantidad requerida <span className="text-destructive"> *</span>
                </th>
                <th className="pb-2 pt-1 text-left text-xs font-medium text-muted-foreground w-10">
                  Acción
                </th>
              </tr>
            </thead>
            <tbody>
              {fields.map((field, index) => (
                <BomLineRow
                  key={field.id}
                  index={index}
                  control={control}
                  items={items}
                  selectedComponentIds={selectedComponentIds}
                  onRemove={onRemoveLine}
                  setValue={setValue}
                />
              ))}
            </tbody>
          </table>
        </div>

        {fields.length === 0 && (
          <p className="text-xs text-muted-foreground text-center py-4">
            No hay componentes agregados. Hacé clic en "Agregar" para comenzar.
          </p>
        )}
      </div>
    </Card>
  )
}

export default BomComponentsTable
