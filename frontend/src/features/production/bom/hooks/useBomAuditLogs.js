import { useState, useEffect, useCallback } from "react";
import { auditLogService } from "@/lib/api/auditLogService";
import privateClient from "@/lib/api/privateClient";
import { enrichBomAuditLogs } from "../dto/bomAuditLog.dto";

const PAGE_SIZE = 10;

/**
 * Hook para obtener logs de auditoría de un BOM, enriquecidos con
 * nombres de usuario y transformación de datos para display.
 *
 * @param {number} parentItemId - ID del item padre (entity_id en audit_log)
 * @returns {object} auditLogs transformados, pagination, loading states
 */
export function useBomAuditLogs(parentItemId) {
  const [auditLogs, setAuditLogs] = useState([]);
  const [page, setPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [userMap, setUserMap] = useState({});

  // Fetch user names for display (falls back to user_id if endpoint unavailable)
  useEffect(() => {
    privateClient
      .get("/user")
      .then((res) => {
        const users = Array.isArray(res.data) ? res.data : res.data?.data || [];
        const map = {};
        users.forEach((u) => {
          map[u.id] = u.name || u.email || `Usuario ${u.id}`;
        });
        setUserMap(map);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!parentItemId) return;

    async function load() {
      setIsLoading(true);
      setError(null);
      try {
        const data = await auditLogService.getByEntity(
          "bom",
          parentItemId,
          page,
          PAGE_SIZE,
        );
        const logs = enrichBomAuditLogs(data.data || [], userMap);
        setAuditLogs(logs);
        setTotalItems(data.pagination.total_items);
        setTotalPages(data.pagination.total_pages);
      } catch (err) {
        setError(err);
      } finally {
        setIsLoading(false);
      }
    }

    load();
  }, [parentItemId, page, refreshKey]);

  const refetch = useCallback(() => {
    setPage(1);
    setRefreshKey((k) => k + 1);
  }, []);

  return {
    auditLogs,
    isLoading,
    error,
    page,
    pageSize: PAGE_SIZE,
    totalItems,
    totalPages,
    changePage: setPage,
    refetch,
  };
}
