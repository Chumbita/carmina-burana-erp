// API pública del feature cookings (cocciones / órdenes de producción).
// El resto de la app debe consumir este barrel en lugar de rutas profundas.
// Las páginas se siguen importando de forma granular desde el router
// (`./pages/<Page>`) para preservar el code-splitting por página.

// Páginas
export { default as ProductionPage } from "./pages/ProductionPage"
export { default as ProductionOrderDetailPage } from "./pages/ProductionOrderDetailPage"

// Servicios
export { productionService } from "./services/productionService"

// Transformaciones de dominio
export {
  buildExecutePayload,
  buildPlanPayload,
  resolveOrderCostLabels,
  scaleBomLines,
} from "./dto/production.dto"
