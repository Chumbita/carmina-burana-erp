# Feature: Nivel 4 — Desacoplamiento arquitectónico de `src/features/production` (`bom` y `cookings`)

Objetivo: refactorizar `src/features/production/bom` y `src/features/production/cookings` bajo el estándar de `Inventario` (contenedor vs. presentación pura, lógica en `hooks/` y `dto/`, servicios en `services/` con `privateClient`, barrels `index.js`).
Branch: `refact/global-refactorization`. Delivery: work-unit commits en la rama actual. Test runner: `npx eslint` + `npm run build` (el frontend no tiene suite de tests).

## Specs

S1. Consumir el barrel de Inventario y eliminar el shim de items:
   - "En `production/cookings/hooks/useProductionsIncompletePage.js` existe un import profundo hacia `gestion_insumos/hooks/useLocationNotification`; actualízalo para consumir el barrel `@/features/Inventario/gestion_insumos`."
   - "Revisa `production/cookings/services/itemService.js` (que era un shim hacia `@/lib/api/itemService`); si ya no es necesario como capa intermedia, haz que los consumidores importen directamente desde `@/lib/api/itemService` y elimina el shim."
   - Aceptación: sin imports profundos hacia otros features; sin shims vacíos.

S2. Dividir los archivos monolíticos en componentes cohesivos + DTOs/hooks:
   - "Archivos monolíticos prioritarios a dividir en componentes cohesivos + DTOs/hooks: `BomDetailPage.jsx`, `ProductionOrderDetailPage.jsx`, `ProductionForm.jsx` y `BomForm.jsx`."
   - Aceptación: cada archivo dividido queda como contenedor/compositor; la presentación pura vive en `components/`; el estado y los cálculos en `hooks/`; las transformaciones de payload/display en `dto/`.

S3. Crear barrels y preservar el code-splitting:
   - "Crea los barrels `index.js` correspondientes en `bom/` y `cookings/` (manteniendo `lazy(() => import(...))` directo a páginas en `app/routes/` si es necesario para preservar chunks granulares)."
   - Aceptación: `bom/index.js` y `cookings/index.js` exportan páginas y piezas públicas; el router sigue con `lazy` por página.

S4. Restricciones estrictas:
   - "NO modifiques otros módulos de `features/` salvo actualizar imports si eliminas shims internos."
   - "NO migres a TanStack Query (Fase 2) ni refactorices `useEffect` locales / `react-refresh` (Fase 3)."
   - "NO cambies contratos funcionales ni el comportamiento de cálculos de recetas/cocciones."

S5. Validación final:
   - "Ejecuta `npx eslint src/features/production src/lib/api src/app` verificando 0 errores nuevos respecto al baseline."
   - "Ejecuta `npm run build` para confirmar compilación limpia."

## Tasks

- T1 — `bom/dto/bom.dto.js` + cableado en `useBomForm`/`useBomEdit` (S2). Route: inline. Status: done.
- T2 — `bom/components/ItemCombobox.jsx` compartido con variantes `default`/`compact`; unifica `BomForm` y `BomDetailPage` (S2). Route: inline. Status: done.
- T3 — `BomForm.jsx` dividido en `BomFormGeneralFields` + `BomComponentsTable` + `BomLineRow` (S2). Route: inline. Status: done.
- T4 — `BomDetailPage.jsx` dividido en `useBomDetailPage` + `BomDetailContent` + `BomDetailSidebar` + `BomComponentsEditor` + `BomDetailPerformanceField` + filas editable/lectura (S2). Route: inline. Status: done.
- T5 — `bom/dto/bomAuditLog.dto.js` + `BomAuditLogHistory`/`BomAuditLogRow`/`BomHeaderChangesTable`/`BomLineChangesTable` (S2). Route: inline. Status: done.
- T6 — Barrel `bom/index.js` (S3). Route: inline. Status: done.
- T7 — Eliminados `cookings/services/itemService.js` (shim sin consumidores) y `cookings/hooks/useBoms.js` (mock sin consumidores); import profundo corregido al barrel de `gestion_insumos` (S1). Route: inline. Status: done.
- T8 — `cookings/dto/production.dto.js`: payloads de plan/completar/actualizar, escalado de receta, etiquetas de estado/fecha/costo y resolución de errores (S2). Route: inline. Status: done.
- T9 — `ProductionForm.jsx` dividido en `useProductionForm` + `ProductionItemSelectField` + `ProductionRecipeField` + `ProductionPlanningFields` + `ProductionIngredientsPanel` (S2). Route: inline. Status: done.
- T10 — `ProductionOrderDetailPage.jsx` dividido en `useProductionOrderDetailPage` + `ProductionOrderHeader` + `ProductionOrderSidebar` + secciones de insumos/planificación/movimientos (S2). Route: inline. Status: done.
- T11 — `NewProductionModal.jsx` con lógica en `useNewProductionModal` (S2). Route: inline. Status: done.
- T12 — `ExecuteProductionModal.jsx` dividido en `useExecuteProductionForm` + `ExecuteProductionFormFields` (S2). Route: inline. Status: done.
- T13 — Filtros de fecha de `ProductionHistoryPage` extraídos a `ProductionHistoryDateFilters` (S2). Route: inline. Status: done.
- T14 — Barrel `cookings/index.js` (S3). Route: inline. Status: done.
- T15 — Validación eslint (5 errores + 1 warning, 1 error menos que el baseline de 6+1) y `npm run build` limpio (S5). Route: inline. Status: done.

## Log

L1 (request verbatim, extracto): "Actúa bajo las reglas de la skill @bulletproof-react-patterns. Ignora cualquier otra skill en este turno. Responde siempre en español. ### Objetivo: Nivel 4 — Desacoplamiento Arquitectónico de `src/features/production` (`bom` y `cookings`). Refactoriza los submódulos `src/features/production/bom/` y `src/features/production/cookings/` siguiendo el mismo estándar establecido en `Inventario` (JS/JSX, React 19 sin `forwardRef`, contenedor vs. presentación pura, lógica en `hooks/` y `dto/`, servicios en `services/` con `privateClient`)."

L2: Baseline eslint (`src/features/production src/lib/api src/app`): 6 errores + 1 warning. Errores `react-hooks/set-state-in-effect` en `useBomPage`, `NewProductionModal`, `useProductionHistoryPage`, `useProductionOrder`, `useProductionsIncompletePage`; `no-unused-vars` (`isValid`) en `ProductionForm`; warning `react-hooks/exhaustive-deps` en `useBomAuditLogs`.

L3 (verificación final): eslint = 5 errores + 1 warning. Se elimina el `no-unused-vars` de `ProductionForm` al reescribirlo; el `set-state-in-effect` de `NewProductionModal` se traslada sin cambios a `useNewProductionModal`. `npm run build` compila sin errores; los chunks `BomDetailPage`, `BomsPage`, `ProductionPage` y `ProductionOrderDetailPage` siguen separados.

L4 (hallazgos para normalización, no corregidos por estar fuera de alcance):
- `bom/pages/BomsPage.jsx` desestructuraba `refreshKey` de `useBomPage()`, que nunca lo devuelve → `key={refreshKey}` en `NewBomModal` era siempre `undefined`. Eliminado como código muerto (sin cambio de comportamiento).
- `bom/hooks/useBomAuditLogs.js` llama `privateClient.get("/user")` directamente dentro del hook: viola la capa `services/`. No existe `src/lib/api/userService.js`; crear uno excede el alcance de esta fase.
- Duplicación de nombre `bomService`: `bom/services/bomService.js` (CRUD de fórmulas) y `cookings/services/bomService.js` (`getItemBom`). No se unifican para no alterar contratos.
- `ProductionForm` recibía `layout` y `optionsError` desde `NewProductionModal` y no los usaba; se eliminaron junto con la nueva firma.
- `BomAuditLogHistory` tenía una rama `else if` vacía en el cálculo de UOM; eliminada al mover el cálculo a `bomAuditLog.dto.js`.
- `statusConfig` estaba duplicado en `ProductionOrderDetailPage`, `ProductionTable` y `ProductionHistoryTable`; ahora todos consumen `getProductionStatus` de `cookings/dto/production.dto.js`.
- `formatDateDMY` estaba duplicado en `ProductionTable`, `ProductionHistoryTable` y `ExecuteProductionModal`; ahora todos usan `formatShortDate` del DTO.
