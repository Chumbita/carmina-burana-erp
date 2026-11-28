import { useState } from "react"
import { ChevronDown, ChevronRight } from "lucide-react"

import { Badge } from "@/components/ui/Badge"
import { TableCell, TableRow } from "@/components/ui/Table"

import {
  AUDIT_ACTION_LABELS,
  AUDIT_ACTION_STYLES,
  AUDIT_HEADER_FIELD_LABELS,
  formatAuditDate,
} from "../dto/bomAuditLog.dto"
import { BomHeaderChangesTable } from "./BomHeaderChangesTable"
import { BomLineChangesTable } from "./BomLineChangesTable"

function SummaryBadge({ count, type }) {
  if (count === 0) return null
  const label = type === "header" ? "campo" : "componente"
  return (
    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
      {count} {label}
      {count !== 1 ? "s" : ""}
    </span>
  )
}

function resolveVersionText(log) {
  if (log.action === "CREATED") return `v${log.newVersion}`
  if (log.oldVersion && log.newVersion) return `v${log.oldVersion} → v${log.newVersion}`
  if (log.newVersion) return `v${log.newVersion}`
  return "—"
}

/**
 * Fila expandible del historial de auditoría de una fórmula.
 */
export function BomAuditLogRow({ log }) {
  const [expanded, setExpanded] = useState(false)
  const hasDetails = log.changedHeaderKeys.length > 0 || log.changedLines.length > 0

  return (
    <>
      <TableRow className={expanded ? "bg-muted/30" : ""}>
        <TableCell>
          <Badge className={AUDIT_ACTION_STYLES[log.action]}>
            {AUDIT_ACTION_LABELS[log.action] ?? log.action}
          </Badge>
        </TableCell>
        <TableCell className="font-medium tabular-nums">{resolveVersionText(log)}</TableCell>
        <TableCell>
          <div className="flex flex-col gap-0.5">
            {log.changedHeaderKeys.map((key) => (
              <span key={key} className="text-xs text-muted-foreground">
                {AUDIT_HEADER_FIELD_LABELS[key] || key}
              </span>
            ))}
            {log.changedLines.length > 0 && (
              <SummaryBadge count={log.changedLines.length} type="line" />
            )}
            {log.changedHeaderKeys.length === 0 && log.changedLines.length === 0 && (
              <span className="text-xs text-muted-foreground">—</span>
            )}
          </div>
        </TableCell>
        <TableCell className="text-sm text-muted-foreground">{log.userName}</TableCell>
        <TableCell className="text-sm text-muted-foreground">
          {formatAuditDate(log.created_at)}
        </TableCell>
        <TableCell className="text-right">
          {hasDetails && (
            <button
              type="button"
              onClick={() => setExpanded(!expanded)}
              className="inline-flex items-center gap-1 text-sm  hover:underline cursor-pointer"
            >
              {expanded ? "Ocultar" : "Ver cambios"}
              {expanded ? <ChevronDown className="size-3" /> : <ChevronRight className="size-3" />}
            </button>
          )}
        </TableCell>
      </TableRow>
      {expanded && (
        <TableRow>
          <TableCell colSpan={6} className="p-0 px-4 pb-3">
            <div className="pt-2 space-y-3">
              <BomHeaderChangesTable log={log} />
              <BomLineChangesTable changes={log.changedLines} />
            </div>
          </TableCell>
        </TableRow>
      )}
    </>
  )
}

export default BomAuditLogRow
