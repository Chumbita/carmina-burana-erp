import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Plus } from 'lucide-react'

import { SupplyEntryLineRow } from './SupplyEntryLineRow'

/**
 * Tabla de artículos del ingreso. Presentación pura: recibe el estado del
 * field array y delega cada fila en SupplyEntryLineRow.
 */
export function SupplyEntryLinesTable({
  fields,
  control,
  register,
  setValue,
  watchedItems,
  errors,
  availableSupplies,
  onAddItem,
  onRemoveItem,
}) {
  return (
    <Card className="min-w-0 py-0">
      <div className="flex min-w-0 flex-col gap-3 p-4 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
              Detalle de insumos recibidos
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Añada los insumos ingresados
              sus cantidades, costos y datos de trazabilidad (lote y vencimiento) para actualizar el inventario
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onAddItem}
            className="w-full cursor-pointer sm:w-auto"
          >
            <Plus data-icon="inline-start" />
            Agregar
          </Button>
        </div>

        <div className="w-full max-w-full overflow-x-auto">
          <table className="w-full border-collapse text-sm sm:min-w-[760px]">
            <thead className="hidden sm:table-header-group">
              <tr className="border-b border-border">
                <th className="pb-2 pt-1 pr-3 text-left text-xs font-medium text-muted-foreground w-10">Nro</th>
                <th className="pb-2 pt-1 pr-3 text-left text-xs font-medium text-muted-foreground">Insumo <span className="text-destructive"> *</span></th>
                <th className="pb-2 pt-1 pr-3 text-left text-xs font-medium text-muted-foreground w-32">Cantidad <span className="text-destructive"> *</span></th>
                <th className="pb-2 pt-1 pr-3 text-left text-xs font-medium text-muted-foreground w-32">Costo unitario <span className="text-destructive"> *</span></th>
                <th className="pb-2 pt-1 pr-3 text-left text-xs font-medium text-muted-foreground w-36">Fecha de vencimiento </th>
                <th className="pb-2 pt-1 pr-3 text-left text-xs font-medium text-muted-foreground w-32">N° lote</th>
                <th className="pb-2 pt-1 pr-3 text-left text-xs font-medium text-muted-foreground w-40">Comentario</th>
                <th className="pb-2 pt-1 text-left text-xs font-medium text-muted-foreground w-10">Acción</th>
              </tr>
            </thead>
            <tbody className="block sm:table-row-group">
              {fields.map((field, index) => (
                <SupplyEntryLineRow
                  key={field.id}
                  index={index}
                  control={control}
                  register={register}
                  setValue={setValue}
                  watchedItems={watchedItems}
                  availableSupplies={availableSupplies}
                  itemErrors={errors.items?.[index]}
                  canRemove={fields.length > 1}
                  onRemove={onRemoveItem}
                />
              ))}
            </tbody>
          </table>
        </div>

        {fields.length === 0 && (
          <p className="text-xs text-muted-foreground text-center py-4">
            No hay artículos agregados. Hacé clic en "Agregar" para comenzar.
          </p>
        )}
      </div>
    </Card>
  )
}
