import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/Table"
import { formatDecimal } from "@/lib/utils/formatters"

import { AUDIT_HEADER_FIELD_LABELS } from "../dto/bomAuditLog.dto"

/**
 * Tabla "antes / después" de los campos del header de la fórmula.
 */
export function BomHeaderChangesTable({ log }) {
  if (!log?.old_data || !log?.new_data || log.changedHeaderKeys.length === 0) return null

  const headerChanges = []
  const seenUom =
    log.changedHeaderKeys.includes("uom_id") || log.changedHeaderKeys.includes("uom_symbol")

  if (log.changedHeaderKeys.includes("quantity")) {
    headerChanges.push({
      key: "quantity",
      label: AUDIT_HEADER_FIELD_LABELS.quantity,
      oldValue:
        log.old_data.quantity != null
          ? `${formatDecimal(log.old_data.quantity)} ${log.old_data.uom_symbol ?? ""}`.trim()
          : "—",
      newValue:
        log.new_data.quantity != null
          ? `${formatDecimal(log.new_data.quantity)} ${log.new_data.uom_symbol ?? ""}`.trim()
          : "—",
    })
  }

  if (seenUom) {
    const oldUom = log.old_data.uom_symbol ?? log.old_data.uom_id ?? "—"
    const newUom = log.new_data.uom_symbol ?? log.new_data.uom_id ?? "—"
    if (String(oldUom) !== String(newUom) && !log.changedHeaderKeys.includes("quantity")) {
      // Si solo cambió la unidad, mostrar fila dedicada
      headerChanges.push({
        key: "uom",
        label: "Unidad",
        oldValue: String(oldUom),
        newValue: String(newUom),
      })
    }
    // Si cambió cantidad + unidad, la cantidad ya incluye el símbolo:
    // no se agrega fila extra para evitar duplicar información.
  }

  // Fallback genérico para cualquier otro header key futuro
  for (const key of log.changedHeaderKeys) {
    if (key === "quantity" || key === "uom_id" || key === "uom_symbol") continue
    headerChanges.push({
      key,
      label: AUDIT_HEADER_FIELD_LABELS[key] || key,
      oldValue: log.old_data[key] != null ? String(log.old_data[key]) : "—",
      newValue: log.new_data[key] != null ? String(log.new_data[key]) : "—",
    })
  }

  if (headerChanges.length === 0) return null

  return (
    <div className="border rounded-md overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="text-xs font-medium">Campo</TableHead>
            <TableHead className="text-xs font-medium w-32 text-center">Antes</TableHead>
            <TableHead className="text-xs font-medium w-32 text-center">Después</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {headerChanges.map((row) => (
            <TableRow key={row.key}>
              <TableCell className="py-1.5 text-sm font-medium">{row.label}</TableCell>
              <TableCell className="py-1.5 text-center text-sm text-muted-foreground tabular-nums">
                {row.oldValue}
              </TableCell>
              <TableCell className="py-1.5 text-center text-sm font-medium tabular-nums">
                {row.newValue}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

export default BomHeaderChangesTable
