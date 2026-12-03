# Feature: Nivel 0 — Normalización global de naming en `src/` (directorios, archivos y componentes)

Objetivo: estandarizar el nombrado de directorios, archivos y componentes del frontend bajo una única convención antes de iniciar la Fase 2 (TanStack Query).
Branch: `refact/global-refactorization`. Delivery: work-unit commits en la rama actual. Test runner: `npx eslint` + `npm run build` (el frontend no tiene suite de tests).

## Specs

S1. Eliminar código muerto verificado (0 importadores):
   - "eliminación de archivos muertos como `SupplyEntryHistory.jsx` / `useSupplyEntryHistory.js`"
   - Aceptación: eliminados `supply-entry/components/SupplyEntryHistory.jsx`, `supply-entry/hooks/useSupplyEntryHistory.js`, `supply-entry/types/supplyEntry.types.js`, `gestion_insumos/components/ImageUpload.jsx`, `gestion_insumos/components/Pagination.jsx`, `components/ui/Sonner.jsx` y el directorio vacío `components/forms/`. El barrel de insumos deja de exportar `Pagination`. Ninguna referencia huérfana.

S2. Consolidar servicios en `src/lib/api/`:
   - "incluyendo la unificación de `bomService` en `lib/api/bomService.js`, extracción de `/user` fuera de `useBomAuditLogs` hacia `lib/api/userService.js`"
   - Aceptación: existe `src/lib/api/bomService.js` con `create`/`getAll`/`getById`/`getItemBom`; desaparecen `production/bom/services/bomService.js` y `production/cookings/services/bomService.js`; existe `userService.getAll()` consumiendo `ENDPOINTS.USER.GET_ALL`; `useBomAuditLogs` no llama `privateClient` directo.

S3. Renombrar archivos al rol/export correcto:
   - "**Hooks (`.js`):** Siempre `camelCase` con prefijo `use` (ej. `use-mobile.js` → `useMobile.js`)."
   - "**Componentes y Páginas (`.jsx`):** Siempre `PascalCase` idéntico al nombre del componente exportado (ej. `SupplyForm.jsx`, `BomDetailPage.jsx`)."
   - Aceptación: `hooks/useIsMobile.js` (exporta `useIsMobile`); `ChartCard.jsx` + `TableCard.jsx` en lugar de `DashboardCards.jsx`; `AlertIndicator.jsx` en lugar de `NotificationComponents.jsx`; `context/authContext.js` solo con el contexto y `hooks/useAuth.js` con el hook.

S4. Renombrar directorios a kebab-case en inglés:
   - "**Directorios (`src/`):** Siempre `kebab-case` en inglés (ej. `Inventario/` → `inventory/`, `gestion_insumos/` → `supplies/`, `DetailPage/` → `detail-page/`)."
   - Aceptación: `src/features/inventory/{brands,suppliers,supply-entry,dashboard,supplies}`; `src/components/shared/detail-page/`. No queda `Inventario`, `gestion_insumos` ni `DetailPage` en rutas de archivo.

S5. Documentar la excepción de shadcn:
   - Decisión del usuario: "dejalos como excepción documentada para no pelear con el CLI en cada add."
   - Aceptación: `components/ui/chart.jsx` y `components/ui/pagination.jsx` conservan minúscula; la excepción queda escrita junto a la convención de naming.

S6. No alterar contratos ni rutas:
   - "verificación de que no se alteran rutas URL del router (`/inventario/...`) ni contratos HTTP."
   - Aceptación: las 19 entradas `path:` de `src/app/routes/index.jsx` y todas las claves de `ENDPOINTS` quedan idénticas; `npx eslint src` sin errores nuevos respecto del baseline y `npm run build` limpio.

## Tasks

- T1 — Eliminar archivos muertos y limpiar el barrel de insumos (S1). Route: inline. Risk: none. Status: done (`c68c2e5`).
- T2 — Unificar `bomService` en `src/lib/api/bomService.js` (S2). Route: inline. Risk: none. Status: done (`c7016ae`).
- T3 — `ENDPOINTS.USER.GET_ALL` + `userService.getAll()` + consumo desde `useBomAuditLogs` (S2). Route: inline. Risk: item 6. Status: done (`c7016ae`).
- T4 — `hooks/use-mobile.js` → `hooks/useIsMobile.js` (S3). Route: inline. Risk: none. Status: done (`d83624d`).
- T5 — Dividir `DashboardCards.jsx` en `ChartCard.jsx` + `TableCard.jsx` (S3). Route: inline. Risk: none. Status: done (`d83624d`).
- T6 — `NotificationComponents.jsx` → `AlertIndicator.jsx` (S3). Route: inline. Risk: none. Status: done (`d83624d`).
- T7 — Dividir `context/authContext.js` en contexto + `hooks/useAuth.js` (S3). Route: inline. Risk: none. Status: done (`d83624d`).
- T8 — Renombrar directorios: `Inventario` → `inventory`, `gestion_insumos` → `supplies`, `DetailPage` → `detail-page` (S4). Route: inline. Risk: none. Status: done (`8d9a68f`).
- T9 — Documentar la excepción de shadcn en `AGENTS.md` (S5). Route: inline. Risk: none. Status: done.
- T10 — Verificación final: `npx eslint src` + `npm run build` + spot check de rutas/ENDPOINTS (S6). Route: inline. Risk: none. Status: in progress.

## Log

L1 (request verbatim): "Actúa bajo las reglas de la skill @bulletproof-react-patterns. Responde siempre en español. ### Objetivo: Auditoría Global de Convenciones de Nombrado y Estructura (`src/`) Queremos estandarizar el nombrado de todos los directorios, archivos y componentes del frontend bajo una única convención profesional antes de iniciar la Fase 2 (TanStack Query). ### Convención Objetivo (Estándar de la industria) 1. **Directorios (`src/`):** Siempre `kebab-case` en inglés (ej. `Inventario/` → `inventory/`, `gestion_insumos/` → `supplies/`, `DetailPage/` → `detail-page/`). 2. **Componentes y Páginas (`.jsx`):** Siempre `PascalCase` idéntico al nombre del componente exportado (ej. `SupplyForm.jsx`, `BomDetailPage.jsx`). 3. **Hooks (`.js`):** Siempre `camelCase` con prefijo `use` (ej. `use-mobile.js` → `useMobile.js`). 4. **Servicios, DTOs, Schemas, Utils, Constants (`.js`):** Siempre `camelCase` con su sufijo de rol (`supplyService.js`, `supply.dto.js`, `supply.schema.js`, `stockStyles.js`). 5. **Idioma:** 100 % inglés en nombres de carpetas, archivos y componentes (manteniendo intactos los textos visibles al usuario en español y los contratos/campos de la API del backend). ### Tarea (Modo Plan — Solo lectura) Escanea todo `src/` y entrega: 1. **Tabla de renombrados de directorios y archivos:** `Ruta actual` → `Ruta propuesta` (incluyendo la unificación de `bomService` en `lib/api/bomService.js`, extracción de `/user` fuera de `useBomAuditLogs` hacia `lib/api/userService.js`, y eliminación de archivos muertos como `SupplyEntryHistory.jsx` / `useSupplyEntryHistory.js`). 2. **Componentes internos mal nombrados:** Si algún componente exportado no coincide con el nombre de su archivo o no sigue `PascalCase`. 3. **Impacto en imports:** Cantidad aproximada de archivos afectados y verificación de que no se alteran rutas URL del router (`/inventario/...`) ni contratos HTTP. **No modifiques ni muevas ningún archivo todavía.**"

L2 (decisión del usuario sobre la excepción de shadcn): "Procedé con la ejecución del plan generado. Con respecto a la decisión a tomar, dejalos como excepción documentada para no pelear con el CLI en cada add." → `components/ui/chart.jsx` y `components/ui/pagination.jsx` NO se renombran; la excepción se documenta en `AGENTS.md`.

L3 (baseline): `git status` limpio en `refact/global-refactorization`, último commit `613aac7`. 290 archivos `.js`/`.jsx` en `src`. Baseline `npx eslint src` = 32 errores + 8 warnings (24 `react-hooks/set-state-in-effect`, 7 `react-refresh/only-export-components`, 1 `react-hooks/purity`, 6 `react-hooks/exhaustive-deps`, 2 `react-hooks/incompatible-library`).

L4 (alcance de la auditoría, evidencia): 6 archivos con imports hacia `@/features/Inventario` (15 sentencias); 11 archivos con imports hacia `shared/DetailPage`; `use-mobile.js` con 1 consumidor (`ui/Sidebar.jsx`); `DashboardCards.jsx` con 3 consumidores; `NotificationComponents.jsx` con 1 consumidor; `chart.jsx` 1, `pagination.jsx` 1; `bomService` con 5 consumidores. Total ≈ 27 archivos y ≈ 38 líneas de import.

L5 (ejecución, evidencia intermedia):
- T1: eliminados 6 archivos + `components/forms/`; `grep` de referencias huérfanas = 0.
- T2/T3: `lib/api/bomService.js` (4 métodos) y `lib/api/userService.js` (`getAll`, `changePassword`); eliminados los 3 servicios de feature. `grep 'privateClient.get("/user")'` = 0.
- T4-T7: renombrados/splits aplicados; 0 referencias a `DashboardCards` y `NotificationComponents`.
- T8: `git mv` de los 3 directorios + reescritura de 18 imports; 0 referencias a `features/Inventario`, `gestion_insumos` o `shared/DetailPage`.
- `git diff` del router: ninguna entrada `path:` modificada. `git diff` de `endpoints.js` vs baseline: solo `+ GET_ALL: '/user'`.
- `npm run build` limpio en cada punto de control (7.31s y 5.99s).
- `npx eslint src`: 30 errores + 7 warnings, frente al baseline 32 + 8. Sin errores nuevos; bajan 2 `set-state-in-effect` (archivos muertos) y 1 `exhaustive-deps` (`useBomAuditLogs`).

L6 (decisiones y hallazgos):
- `userService` se movió completo a `src/lib/api/userService.js` (no solo `getAll`): el pedido explícito apuntaba a `lib/api/userService.js`, y `features/*` no debe importar de otro feature (regla de bulletproof-react). Queda alineado con `brandService`/`supplierService`/`uomService`/`itemService`, que ya viven en `lib/api/`.
- `useBomAuditLogs`: se agregó `userMap` a las dependencias del efecto de carga. Sin eso, los logs se enriquecían con el mapa vacío y los nombres de usuario solo aparecían al cambiar de página. Cambio de comportamiento intencional y observable (nombres reales en vez de `Usuario <id>`).
- El paquete `sonner` queda en `package.json` sin uso tras eliminar `ui/Sonner.jsx`. No se retira la dependencia: es un cambio de entorno fuera del alcance de naming.
- No se renombraron `ui/chart.jsx` ni `ui/pagination.jsx` (decisión L2); la excepción quedó escrita en `AGENTS.md`.
- Fuera de alcance, sin tocar: `supplyService`, `packagingSupplyService`, `supplyEntryService`, `productionService` e `inventoryDashboardService` siguen en `features/*/services/`. Su migración a `lib/api/` es una decisión de arquitectura separada.
- Fuera de alcance, sin tocar: la ruta duplicada `/production/cookings` (además de `/produccion/cocciones`) en `app/routes/index.jsx`.
