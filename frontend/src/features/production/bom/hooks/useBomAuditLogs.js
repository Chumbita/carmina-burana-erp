import { useCallback, useMemo, useState } from "react"
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query"

import { auditLogService } from "@/lib/api/auditLogService"
import { userService } from "@/lib/api/userService"
import { queryKeys } from "@/lib/query-keys"
import { enrichBomAuditLogs } from "../dto/bomAuditLog.dto"

const PAGE_SIZE = 10

/**
 * Hook para obtener logs de auditoría de un BOM, enriquecidos con
 * nombres de usuario y transformación de datos para display.
 *
 * Cachea los nombres de usuario en `queryKeys.user.lists()` (compartido por
 * toda la app) y el historial en `queryKeys.auditLogs.entity(...)`.
 *
 * @param {number} parentItemId - ID del item padre (entity_id en audit_log)
 * @returns {object} auditLogs transformados, pagination, loading states
 */
export function useBomAuditLogs(parentItemId) {
  const [page, setPage] = useState(1)
  const queryClient = useQueryClient()

  // Nombres de usuario para el display (si falla, se cae a "Usuario #id").
  const usersQuery = useQuery({
    queryKey: queryKeys.user.lists(),
    queryFn: () => userService.getAll(),
    retry: false,
  })

  const userMap = useMemo(() => {
    const map = {}
    for (const user of usersQuery.data ?? []) {
      map[user.id] = user.name || user.email || `Usuario ${user.id}`
    }
    return map
  }, [usersQuery.data])

  const auditLogsQuery = useQuery({
    queryKey: queryKeys.auditLogs.entity("bom", parentItemId, { page }),
    queryFn: () => auditLogService.getByEntity("bom", parentItemId, page, PAGE_SIZE),
    enabled: Boolean(parentItemId),
    placeholderData: keepPreviousData,
  })

  const data = auditLogsQuery.data
  const auditLogs = useMemo(
    () => enrichBomAuditLogs(data?.data ?? [], userMap),
    [data, userMap],
  )

  const refetch = useCallback(() => {
    setPage(1)
    return queryClient.invalidateQueries({
      queryKey: queryKeys.auditLogs.entityHistory("bom", parentItemId),
    })
  }, [queryClient, parentItemId])

  return {
    auditLogs,
    isLoading: auditLogsQuery.isFetching,
    error: auditLogsQuery.error ?? null,
    page,
    pageSize: PAGE_SIZE,
    totalItems: data?.pagination?.total_items ?? 0,
    totalPages: data?.pagination?.total_pages ?? 0,
    changePage: setPage,
    refetch,
  }
}
