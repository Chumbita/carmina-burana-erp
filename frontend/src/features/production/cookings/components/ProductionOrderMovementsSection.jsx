import { DataTable } from "@/components/shared/DataTable"
import { formatDecimal } from "@/lib/utils/formatters"

const MOVEMENT_COLUMNS = [
  { header: "Nro", accessor: "id", render: (_value, _row, index) => index + 1 },
  { header: "Insumo", accessor: "item_name" },
  { header: "Lote", accessor: "lot_code" },
  {
    header: "Cantidad",
    accessor: "quantity",
    render: (value, row) => (
      <span className="font-medium">
        {formatDecimal(value)} {row.uom_symbol}
      </span>
    ),
  },
]

/**
 * Movimientos de una orden finalizada: insumos consumidos y producto obtenido.
 */
export function ProductionOrderMovementsSection({ order }) {
  return (
    <div className="space-y-6">
      <section className="bg-card text-card-foreground rounded-lg border shadow-sm p-4 space-y-4">
        <h2 className="text-lg font-semibold">Insumos consumidos</h2>
        {order?.consumptions?.length ? (
          <DataTable columns={MOVEMENT_COLUMNS} data={order.consumptions} />
        ) : (
          <p className="text-sm text-muted-foreground">
            La orden no registra consumo de insumos.
          </p>
        )}
      </section>

      <section className="bg-card text-card-foreground rounded-lg border shadow-sm p-4 space-y-4">
        <h2 className="text-lg font-semibold">Producto obtenido</h2>
        {order?.outputs?.length ? (
          <DataTable columns={MOVEMENT_COLUMNS} data={order.outputs} />
        ) : (
          <p className="text-sm text-muted-foreground">
            La orden no registra producción obtenida.
          </p>
        )}
      </section>
    </div>
  )
}

export default ProductionOrderMovementsSection
