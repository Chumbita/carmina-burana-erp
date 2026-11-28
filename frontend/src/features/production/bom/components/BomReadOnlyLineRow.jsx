import { formatDecimal } from "@/lib/utils/formatters"

/**
 * Fila de solo lectura de un componente de la fórmula.
 */
export function BomReadOnlyLineRow({ line, index }) {
  return (
    <tr className="border-b last:border-0 hover:bg-muted/40">
      <td className="py-2 pr-3 text-xs tabular-nums text-muted-foreground w-12 text-center">
        {index + 1}
      </td>
      <td className="py-2 pr-3 text-sm">{line.component_item_name}</td>
      <td className="py-2 pr-2 w-36 text-sm tabular-nums">
        {formatDecimal(line.quantity)}{" "}
        <span className="text-muted-foreground text-xs">{line.uom_symbol}</span>
      </td>
      <td className="py-2 w-9" />
    </tr>
  )
}

export default BomReadOnlyLineRow
