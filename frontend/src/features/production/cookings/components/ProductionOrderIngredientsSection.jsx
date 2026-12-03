import { DataTable } from "@/components/shared/DataTable"
import { formatDecimal } from "@/lib/utils/formatters"

const INGREDIENT_COLUMNS = [
  { header: "Nro", accessor: "id", render: (_value, _row, index) => index + 1 },
  { header: "Insumo", accessor: "component_item_name" },
  {
    header: "Cantidad requerida",
    accessor: "required_quantity",
    render: (value, row) => (
      <span className="font-medium">
        {formatDecimal(value)} {row.uom_symbol}
      </span>
    ),
  },
]

/**
 * Insumos comprometidos por una orden planificada.
 */
export function ProductionOrderIngredientsSection({ order }) {
  return (
    <section className="bg-card text-card-foreground rounded-lg border shadow-sm p-4 space-y-4">
      <h2 className="text-lg font-semibold">Insumos comprometidos</h2>
      {order?.ingredients?.length ? (
        <DataTable columns={INGREDIENT_COLUMNS} data={order.ingredients} />
      ) : (
        <p className="text-sm text-muted-foreground">
          No se encontró una receta activa para calcular los insumos de esta producción.
        </p>
      )}
    </section>
  )
}

export default ProductionOrderIngredientsSection
