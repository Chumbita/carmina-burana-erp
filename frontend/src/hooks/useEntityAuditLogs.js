import { useCallback, useState } from "react"
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query"

import { auditLogService } from "@/lib/api/auditLogService"
import { queryKeys } from "@/lib/query-keys"

const PAGE_SIZE = 10

/**
 * Registro de actividad paginado de una entidad.
 * `refetch` conserva la firma previa: vuelve a la primera página e invalida
 * el historial de la entidad.
 */
export function useEntityAuditLogs(entityType, entityId) {
  const [page, setPage] = useState(1)
  const queryClient = useQueryClient()

  const auditLogsQuery = useQuery({
    queryKey: queryKeys.auditLogs.entity(entityType, entityId, { page }),
    queryFn: () => auditLogService.getByEntity(entityType, entityId, page, PAGE_SIZE),
    enabled: Boolean(entityType && entityId),
    placeholderData: keepPreviousData,
  })

  const refetch = useCallback(() => {
    setPage(1)
    return queryClient.invalidateQueries({
      queryKey: queryKeys.auditLogs.entityHistory(entityType, entityId),
    })
  }, [queryClient, entityType, entityId])

  const data = auditLogsQuery.data

  return {
    auditLogs: data?.data ?? [],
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
