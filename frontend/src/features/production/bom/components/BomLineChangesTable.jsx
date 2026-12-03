import { Badge } from "@/components/ui/Badge"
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
 * Tabla "antes / después" de los componentes modificados de la fórmula.
 */
export function BomLineChangesTable({ changes }) {
  if (!changes || changes.length === 0) return null

  return (
    <div className="border rounded-md overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="text-xs font-medium">Componente</TableHead>
            <TableHead className="text-xs font-medium w-24 text-center">Antes</TableHead>
            <TableHead className="text-xs font-medium w-24 text-center">Después</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {changes.map((change) => (
            <TableRow key={change.component_item_id}>
              <TableCell className="py-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-sm">{change.component_name}</span>
                  {change.type === "added" && (
                    <Badge className="bg-green-100 text-green-800 text-[10px]">
                      + Agregado
                    </Badge>
                  )}
                  {change.type === "removed" && (
                    <Badge className="bg-red-100 text-red-800 text-[10px]">
                      - Eliminado
                    </Badge>
                  )}
                  {change.type === "modified" && (
                    <Badge className="bg-amber-100 text-amber-800 text-[10px]">
                      ~ Modificado
                    </Badge>
                  )}
                </div>
              </TableCell>
              <TableCell className="py-1.5 text-center">
                {change.oldQty != null ? (
                  <span className="text-sm text-muted-foreground tabular-nums">
                    {formatDecimal(change.oldQty)} {change.oldUom}
                  </span>
                ) : (
                  <span className="text-xs text-muted-foreground">—</span>
                )}
              </TableCell>
              <TableCell className="py-1.5 text-center">
                {change.newQty != null ? (
                  <span className="text-sm tabular-nums">
                    {formatDecimal(change.newQty)} {change.newUom}
                  </span>
                ) : (
                  <span className="text-xs text-muted-foreground">—</span>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

export default BomLineChangesTable
