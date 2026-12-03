import { useState } from "react"
import { BeerIcon } from "lucide-react"

import { Badge } from "@/components/ui/Badge"
import { formatDate, formatDateTime, formatDecimal } from "@/lib/utils/formatters"

import { getProductionStatus } from "../dto/production.dto"

const DESCRIPTION_CLAMP_LENGTH = 35

function Divider() {
  return <div className="border-t border-border" />
}

/** Fila de información del sidebar: título a la izquierda, dato a la derecha. */
function InfoRow({ label, value }) {
  return (
    <div className="flex justify-between gap-3 text-sm">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className="font-medium text-right break-words">{value}</span>
    </div>
  )
}

/**
 * Descripción del sidebar, debajo del título. Cuando el texto es muy largo
 * se recorta a 2 líneas y permite expandir/colapsar con "Ver más / Ver menos".
 */
function DescriptionSection({ description }) {
  const [expanded, setExpanded] = useState(false)
  const isLong = description.length > DESCRIPTION_CLAMP_LENGTH

  return (
    <div className="space-y-1">
      <span className="block text-sm text-muted-foreground">Descripción</span>
      <p
        className={`text-sm font-medium break-words ${
          isLong && !expanded ? "line-clamp-2" : ""
        }`}
      >
        {description}
      </p>
      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="cursor-pointer text-xs text-primary underline-offset-2 hover:underline"
        >
          {expanded ? "Ver menos" : "Ver más"}
        </button>
      )}
    </div>
  )
}

/**
 * Sidebar de metadatos de la orden de producción.
 */
export function ProductionOrderSidebar({
  order,
  isPlanned,
  unitCostLabel,
  totalCostLabel,
}) {
  const status = getProductionStatus(order?.status)

  return (
    <aside className="bg-card text-card-foreground rounded-lg border shadow-sm p-4 flex flex-col gap-3">
      <div className="aspect-square bg-muted rounded-md flex items-center justify-center">
        <BeerIcon className="h-10 w-10 text-muted-foreground" />
      </div>

      <InfoRow
        label="Estado"
        value={
          <Badge className={`font-medium shadow-none ${status.className}`}>
            {status.label}
          </Badge>
        }
      />

      <Divider />

      <div className="space-y-2">
        <InfoRow label="Receta" value={`v${order?.bom_version ?? "-"}`} />
        <InfoRow
          label="Cantidad planificada"
          value={`${formatDecimal(order?.planned_quantity)} ${order?.base_uom_symbol ?? ""}`}
        />
        {!isPlanned && (
          <InfoRow
            label="Cantidad producida"
            value={`${formatDecimal(order?.produced_quantity)} ${order?.base_uom_symbol ?? ""}`}
          />
        )}
        {isPlanned && order?.ingredients?.length > 0 && (
          <InfoRow label="Insumos comprometidos" value={order.ingredients.length} />
        )}
        <InfoRow label="Programada" value={formatDate(order?.schedule_date)} />
        {order?.completed_at && (
          <InfoRow label="Finalización" value={formatDateTime(order.completed_at)} />
        )}
        <InfoRow label="Costo unitario estimado" value={unitCostLabel} />
        <InfoRow label="Costo total estimado" value={totalCostLabel} />
      </div>

      {order?.description && (
        <>
          <Divider />
          <DescriptionSection description={order.description} />
        </>
      )}
    </aside>
  )
}

export default ProductionOrderSidebar
