import { Plus } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

import { RecipeIngredientRow } from "./RecipeIngredientRow";

export function RecipeIngredientsTable({
  group,
  groupItems,
  groupRows,
  control,
  selectedIngredientIds,
  onAddLine,
  onRemoveLine,
  setValue,
  optionsLoading,
  canRemoveLine = true,
  emptyMessage = "No hay insumos agregados en esta categoría. Haga clic en “Agregar” para comenzar.",
}) {
  return (
    <Card className="py-0">
      <div className="p-6 flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm uppercase font-bold tracking-wide">
              {group.label}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Seleccione los insumos de esta categoría e indique la cantidad
              requerida.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={optionsLoading || groupItems.length === 0}
            onClick={() => onAddLine(group.id)}
            className="cursor-pointer"
          >
            <Plus data-icon="inline-start" />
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
                  Insumo <span className="text-destructive">*</span>
                </th>
                <th className="pb-2 pt-1 pr-3 text-left text-xs font-medium text-muted-foreground w-44">
                  Cantidad requerida <span className="text-destructive">*</span>
                </th>
                <th className="pb-2 pt-1 text-left text-xs font-medium text-muted-foreground w-10">
                  Acción
                </th>
              </tr>
            </thead>
            <tbody>
              {groupRows.map(({ line, index }, groupIndex) => (
                <RecipeIngredientRow
                  key={line.id}
                  index={index}
                  number={groupIndex + 1}
                  control={control}
                  items={groupItems}
                  selectedIngredientIds={selectedIngredientIds}
                  onRemove={onRemoveLine}
                  setValue={setValue}
                  groupId={group.id}
                  canRemove={canRemoveLine}
                />
              ))}
            </tbody>
          </table>
        </div>

        {groupRows.length === 0 && (
          <p className="text-xs text-muted-foreground text-center py-4">
            {emptyMessage}
          </p>
        )}
      </div>
    </Card>
  );
}
