// API pública del feature bom (fórmulas de producción).
// El resto de la app debe consumir este barrel en lugar de rutas profundas.
// Las páginas se siguen importando de forma granular desde el router
// (`./pages/<Page>`) para preservar el code-splitting por página.

// Páginas
export { default as BomsPage } from "./pages/BomsPage"
export { default as BomDetailPage } from "./pages/BomDetailPage"

// Componentes reutilizables por otros features
export { BomAuditLogHistory } from "./components/BomAuditLogHistory"

// Servicios
export { bomService } from "./services/bomService"

// Transformaciones de dominio
export { buildBomPayload, toBomEditFormValues } from "./dto/bom.dto"
