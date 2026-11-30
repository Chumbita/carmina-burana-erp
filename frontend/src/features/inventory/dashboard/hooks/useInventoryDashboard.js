import { useMemo } from "react"
import { useQuery } from "@tanstack/react-query"

import { EMPTY_INVENTORY_DASHBOARD } from "../constants/inventoryDashboard.constants"
import {
  buildCategoryData,
  buildStatusData,
  buildStatusLegend,
  getMaxCategoryStock,
} from "../dto/inventoryDashboard.dto"
import { inventoryDashboardService } from "../services/inventoryDashboardService"
import { queryKeys } from "@/lib/query-keys"

/**
 * Estado del dashboard de inventario: consulta cacheadas del endpoint
 * analítico y derivación de los datasets de las gráficas.
 */
export function useInventoryDashboard() {
  const dashboardQuery = useQuery({
    queryKey: queryKeys.inventoryDashboard.metrics(),
    queryFn: () => inventoryDashboardService.get(),
  })

  const dashboard = dashboardQuery.data ?? EMPTY_INVENTORY_DASHBOARD
  const status = dashboardQuery.isPending
    ? "loading"
    : dashboardQuery.isError
      ? "error"
      : "ready"
  const { refetch: loadDashboard } = dashboardQuery

  const hasStockData = dashboard.summary.active > 0
  const statusData = useMemo(() => buildStatusData(dashboard.stock_by_status), [dashboard.stock_by_status])
  const statusLegend = useMemo(() => buildStatusLegend(dashboard.stock_by_status), [dashboard.stock_by_status])
  const categoryData = useMemo(() => buildCategoryData(dashboard.stock_by_category), [dashboard.stock_by_category])
  const maxCategoryStock = useMemo(() => getMaxCategoryStock(categoryData), [categoryData])

  return {
    dashboard,
    status,
    hasStockData,
    statusData,
    statusLegend,
    categoryData,
    maxCategoryStock,
    // Conserva la firma previa: reintenta la carga del dashboard.
    loadDashboard,
  }
}
