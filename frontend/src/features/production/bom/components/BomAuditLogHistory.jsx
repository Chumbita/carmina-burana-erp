import { useState } from "react"

import { TablePagination } from "@/components/shared/TablePagination"
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/Table"

import { useBomAuditLogs } from "../hooks/useBomAuditLogs"
import { BomAuditLogRow } from "./BomAuditLogRow"

/**
 * Historial de auditoría de una fórmula. Solo compone tabla, estados y paginación.
 */
export function BomAuditLogHistory({ parentItemId, refreshKey }) {
  const {
    auditLogs,
    isLoading,
    error,
    page,
    pageSize,
    totalItems,
    totalPages,
    changePage,
    refetch,
  } = useBomAuditLogs(parentItemId)

  const [manualRefresh, setManualRefresh] = useState(0)

  // React to external refreshKey changes
  if (refreshKey > 0 && refreshKey !== manualRefresh) {
    setManualRefresh(refreshKey)
    refetch()
  }

  if (isLoading && !auditLogs.length) {
    return (
      <p className="text-sm text-muted-foreground">Cargando historial de actividad...</p>
    )
  }

  if (error) {
    return <p className="text-sm text-destructive">Error al cargar el historial de actividad.</p>
  }

  if (!auditLogs.length && !totalItems) {
    return (
      <p className="text-sm text-muted-foreground">
        Sin registros de actividad para esta fórmula.
      </p>
    )
  }

  return (
    <div className={isLoading ? "space-y-4 opacity-60" : "space-y-4"}>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="font-bold">Acción</TableHead>
            <TableHead className="font-bold">Versión</TableHead>
            <TableHead className="font-bold">Cambios</TableHead>
            <TableHead className="font-bold">Usuario</TableHead>
            <TableHead className="font-bold">Fecha</TableHead>
            <TableHead className="font-bold text-right">Detalle</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {auditLogs.map((log) => (
            <BomAuditLogRow key={log.id} log={log} />
          ))}
        </TableBody>
      </Table>

      <TablePagination
        page={page}
        totalPages={totalPages}
        totalItems={totalItems}
        pageSize={pageSize}
        onChangePage={changePage}
      />
    </div>
  )
}

export default BomAuditLogHistory
