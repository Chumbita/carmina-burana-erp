// Convención única de query keys para todo el frontend.
//
// Reglas:
// 1. Cada módulo de negocio agrupa sus keys bajo su propio namespace.
// 2. La key raíz es [root] y siempre se usa un array (nunca un string suelto).
// 3. Jerarquía fija por módulo para que la invalidación por prefijo funcione:
//      [root]                  -> invalida TODO el módulo
//      [root, "list"]          -> invalida todos los listados
//      [root, "list", params]  -> invalida un listado con filtros concretos
//      [root, "detail"]        -> invalida todos los detalles
//      [root, "detail", id]    -> invalida un detalle concreto
// 4. Los subrecursos cuelgan del detalle del padre:
//      [root, "detail", id, "<subrecurso>"]
// 5. Los parámetros/filtros siempre van como objeto serializable y como último
//    elemento de la key, para que el cache no colisione entre combinaciones.
//
// Uso típico:
//   useQuery({ queryKey: queryKeys.supplies.list(filters), queryFn: ... })
//   queryClient.invalidateQueries({ queryKey: queryKeys.supplies.all })

function createResourceKeys(root) {
  return {
    all: [root],
    lists: () => [root, "list"],
    list: (params) => [root, "list", params ?? {}],
    details: () => [root, "detail"],
    detail: (id) => [root, "detail", id],
  };
}

export const queryKeys = {
  // Ítems base (compartidos por supplies, inputs y products).
  items: {
    ...createResourceKeys("items"),
    options: () => ["items", "options"],
    manufacturable: () => ["items", "manufacturable"],
    transactions: (id) => ["items", "detail", id, "transactions"],
    bom: (id) => ["items", "detail", id, "bom"],
  },

  brands: createResourceKeys("brands"),

  uoms: {
    ...createResourceKeys("uoms"),
    options: () => ["uoms", "options"],
  },

  // Registro de actividad por entidad (historial de auditoría).
  auditLogs: {
    all: ["audit-logs"],
    entityHistory: (entityType, entityId) => ["audit-logs", "entity", entityType, entityId],
    entity: (entityType, entityId, params) => [
      "audit-logs",
      "entity",
      entityType,
      entityId,
      params ?? {},
    ],
  },

  suppliers: {
    ...createResourceKeys("suppliers"),
    options: () => ["suppliers", "options"],
  },

  supplies: {
    ...createResourceKeys("supplies"),
    lots: (itemId) => ["supplies", "detail", itemId, "lots"],
  },

  // Entradas de insumo (ingresos de mercadería).
  supplyEntries: createResourceKeys("supply-entries"),

  // Agregados analíticos del dashboard de inventario (KPIs y gráficas).
  inventoryDashboard: {
    ...createResourceKeys("inventory-dashboard"),
    metrics: () => ["inventory-dashboard", "metrics"],
  },

  boms: createResourceKeys("boms"),

  recipes: {
    ...createResourceKeys("recipes"),
    options: (params) => ["recipes", "options", params ?? {}],
  },

  // Órdenes de producción ("cocinas").
  cookings: {
    ...createResourceKeys("cookings"),
    incomplete: () => ["cookings", "incomplete"],
    history: (params) => ["cookings", "history", params ?? {}],
  },

  user: {
    ...createResourceKeys("user"),
    me: () => ["user", "me"],
  },

  // Bandeja de notificaciones del usuario.
  notifications: createResourceKeys("notifications"),

  // Módulo de barriles: catálogos configurables (estados, ubicaciones, capacidades).
  kegs: {
    ...createResourceKeys("kegs"),
    catalog: (catalog) => ["kegs", "config", catalog],
    labels: () => ["kegs", "labels"],
    fillableLots: () => ["kegs", "fillable-lots"],
    fillPlan: (lotId) => ["kegs", "fillable-lots", lotId, "recommendation"],
  },
};
