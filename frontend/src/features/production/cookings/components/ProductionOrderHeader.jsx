import { ArrowLeft, Play, Trash2, X } from "lucide-react"

import { Button } from "@/components/ui/Button"

/**
 * Encabezado del detalle de orden: nombre del producto y acciones contextuales.
 */
export function ProductionOrderHeader({
  order,
  isPlanned,
  isDone,
  onExecute,
  onCancel,
  onDiscard,
}) {
  return (
    <header className="lg:col-span-2 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="cursor-pointer"
          onClick={() => window.history.back()}
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-2xl font-semibold tracking-tight">{order?.item_name}</h1>
      </div>

      <div className="flex items-center gap-2">
        {isPlanned && (
          <>
            <Button size="sm" className="gap-1.5 cursor-pointer" onClick={onExecute}>
              <Play className="h-3.5 w-3.5 fill-current" /> Ejecutar
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 cursor-pointer border-destructive/50 text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={onCancel}
            >
              <X className="h-3.5 w-3.5" /> Cancelar
            </Button>
          </>
        )}
        {isDone && (
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5 cursor-pointer border-destructive/50 text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={onDiscard}
          >
            <Trash2 className="h-3.5 w-3.5" /> Descartar
          </Button>
        )}
      </div>
    </header>
  )
}

export default ProductionOrderHeader
