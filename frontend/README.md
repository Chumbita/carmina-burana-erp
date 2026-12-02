# Frontend — Carmina Burana ERP

Fuente de verdad de la arquitectura de `frontend/src`. Toda implementación nueva
debe seguir estas convenciones. Si algo de este documento no coincide con el
código, **el documento manda** y el código se corrige.

## Inicio rápido

```bash
pnpm install                      # instalar dependencias
cp .env.example .env              # crear .env y completar variables
pnpm dev                          # servidor de desarrollo
```

La URL del backend se define en `VITE_API_URL` dentro de `.env`. En el código, las
variables de entorno se leen con `import.meta.env.VARIABLE`.

## Verificación obligatoria antes de cada PR

```bash
pnpm run lint    # 0 errores, 0 warnings
pnpm run build   # build limpio
```

---

## 1. Estructura de carpetas

```
src/
├── app/                    # Shell de la aplicación (composition root)
│   ├── providers/          # Providers globales (Auth, Notification, QueryClient)
│   └── routes/             # Router, guards
├── components/
│   ├── ui/                 # Primitivas shadcn (sin lógica de negocio)
│   ├── layout/             # Estructura: sidebar, navbar, contenedores
│   └── shared/             # Reutilizable por 2+ features (DataTable, AuditLogHistory)
├── features/               # Módulos de negocio (ver §1.1)
├── hooks/                  # Hooks globales: infraestructura del shell o reutilizados por 2+ features
├── lib/
│   ├── api/                # Clientes HTTP, endpoints y servicios compartidos
│   ├── query-keys.js       # Factory única de query keys
│   ├── react-query.js      # QueryClient y defaults globales
│   └── utils/              # Utilidades puras
└── styles/
```

### 1.1 Esqueleto de una feature

```
features/<dominio>/                 # kebab-case
├── <submodulo>/                    # opcional (ej. inventory/supplies)
│   ├── components/                 # Contenedor + presentación
│   ├── dto/                        # *.dto.js — transformación API ↔ UI
│   ├── hooks/                      # use*.js — queries, mutations, estado de pantalla
│   ├── pages/                      # Página de ruta (contenedor delgado)
│   ├── schemas/                    # *.schema.js — Zod
│   ├── services/                   # *Service.js — HTTP exclusivo de la feature
│   ├── utils/                      # Helpers de presentación
│   ├── constants/                  # Opcional
│   └── index.js                    # API pública del feature (§4)
```

**Regla de oro:** una página compone, un contenedor orquesta, un componente
presenta. Si un `components/*.jsx` tiene `useQuery`, `useMutation` o `useNavigate`
mezclado con JSX de presentación, se divide.

---

## 2. Convención de nombres

| Elemento | Convención | Ejemplo |
|---|---|---|
| Directorios | `kebab-case`, inglés | `detail-page/`, `supply-entry/` |
| Componentes y páginas | `PascalCase`, idéntico al export | `SupplyForm.jsx`, `BomDetailPage.jsx` |
| Hooks | `camelCase` con prefijo `use` | `useSupplies.js`, `useProductionOrder.js` |
| Servicios | `*Service.js` | `supplyService.js` |
| DTOs | `*.dto.js` | `supply.dto.js` |
| Schemas Zod | `*.schema.js` | `supply.schema.js` |
| Utils / constants | `camelCase` + rol | `stockStyles.js`, `formatters.js` |
| Columnas de tabla | `*Columns.jsx` | `lotsColumns.jsx` |
| Contexto React | `xContext.js` (objeto + hook) | `authContext.js`, `sidebarContext.js` |
| Provider React | `XProvider.jsx` (sólo componente) | `AuthProvider.jsx` |
| Variantes CVA | `xVariants.js` | `buttonVariants.js` |

**Idioma:** nombres de archivos, carpetas e identificadores en **inglés**. Textos
visibles al usuario, rutas URL del router (`/inventario/...`, `/produccion/...`) y
contratos/campos de la API del backend permanecen en **español**.

**Contexto vs Provider:** el archivo `xContext.js` exporta el objeto de contexto y
el hook consumidor; el `XProvider.jsx` exporta únicamente el componente. Esta
separación es obligatoria: mezclar ambos en un mismo archivo dispara
`react-refresh/only-export-components` y rompe el hot reload.

**Excepción documentada (shadcn):** `components/ui/chart.jsx` y
`components/ui/pagination.jsx` conservan minúscula porque los genera el CLI.
Ver `src/components/ui/README.md`. Cualquier archivo nuevo que no genere el CLI
sigue `PascalCase`.

---

## 3. Frontera de la capa HTTP

Existen exactamente **dos** lugares donde se habla con el backend:

| Ubicación | Contenido | Consumidores permitidos |
|---|---|---|
| `src/lib/api/` | `privateClient`, `publicClient`, `httpClient`, `endpoints.js` y servicios de dominios compartidos por 2+ features (`brandService`, `bomService`, `supplierService`, `uomService`, `itemService`, `userService`, `notificationService`, `auditLogService`, `transactionService`) | Hooks de cualquier feature, `components/shared/` |
| `src/features/<x>/services/` | Servicios **exclusivos** de esa feature (`supplyService`, `packagingSupplyService`, `supplyEntryService`, `productionService`, `inventoryDashboardService`, `authService`) | **Sólo** hooks y providers de la misma feature |

Reglas:

1. **Prohibido** importar `axios`, `privateClient`, `publicClient` o `httpClient`
   fuera de `lib/api/` y `features/<x>/services/`. Un componente nunca hace HTTP:
   consume un hook.
2. Los servicios no conocen React: reciben y devuelven datos planos. La
   transformación al shape de UI vive en `dto/`.
3. Un servicio de feature **no se promueve** a `lib/api/` hasta que lo consuma
   una segunda feature. Promoción prematura crea acoplamiento, no reutilización.
4. El flujo es unidireccional: `componente → hook → servicio → httpClient`.
   Nunca al revés, nunca salteado.

---

## 4. Barrels (`index.js`)

El `index.js` de cada feature es su **API pública**. Define qué puede usar el
resto de la aplicación.

**Permitido exportar:**

- Páginas (`export { default as XPage } from './pages/XPage'`)
- Componentes reutilizables fuera del feature
- Hooks de dominio consumidos por otros módulos
- DTOs, schemas y utilidades de presentación compartidas

**Prohibido exportar:**

- **Servicios.** Nunca. Si un consumidor externo necesita un servicio, importa
  `@/lib/api/<servicio>` de forma explícita; si el servicio vive en
  `features/<x>/services/`, no debe consumirse desde fuera: exponé un hook.

Reglas de consumo:

1. Fuera de la feature: `import { useSupplies } from '@/features/inventory/supplies'`.
   **Prohibido** el import profundo (`@/features/x/hooks/useX`, `@/features/x/services/*`).
2. Dentro de la feature: import relativo (`../services/supplyService`).
3. Las páginas se importan granularmente desde `app/routes/` para preservar el
   code-splitting por ruta.
4. Jerarquía de dependencias, en un solo sentido:

   ```
   app → features → components/shared → components/ui → lib
   ```

   `lib/` y `components/shared/` **no** importan de `features/`. Si necesitan
   algo de un feature, el código está mal ubicado: se promueve o se duplica.

---

## 5. TanStack Query

### 5.1 Configuración global

Todo pasa por `src/lib/react-query.js`. Prohibido crear `QueryClient` en una
feature o definir `staleTime`/`retry` locales sin justificación escrita.

### 5.2 Query keys

Obligatorio usar la factory de `src/lib/query-keys.js`:

```js
// Correcto
useQuery({ queryKey: queryKeys.supplies.list(filters), queryFn: ... })

// Prohibido
useQuery({ queryKey: ['supplies', filters], queryFn: ... })
```

Jerarquía fija: `[root]` → `[root, "list"]` → `[root, "list", params]`, y
`[root, "detail"]` → `[root, "detail", id]` → `[root, "detail", id, "subrecurso"]`.
Así la invalidación por prefijo funciona sin enumerar casos.

### 5.3 `refetchOnWindowFocus: false` en formularios editables

El default global es `true`. **Toda query cuyo resultado alimenta un formulario
editable debe declarar `refetchOnWindowFocus: false`**, porque un refetch en
segundo plano cambia la identidad del objeto y pisa lo que el usuario escribió.

Aplicado hoy en: `useSupply`, `usePackagingSupply`, `useSupplierDetail`,
`useBrandDetail`, `useSupplyEntryDetail`, `useBom`, `useProductionOrder`.

### 5.4 Tabla de invalidaciones cruzadas

Toda mutación declara en `onSuccess` qué keys invalida. Una mutación sin
invalidación deja datos fantasma en pantalla.

| Mutación | Hook | Keys a invalidar |
|---|---|---|
| Crear insumo/envase | `useSupplies.createMutation`, `useCreateSupply.createMutation` | `supplies.all`, `items.all` |
| Actualizar insumo/envase | `useSupplies.updateMutation`, `useSupply.updateMutation`, `usePackagingSupply.updateMutation` | `supplies.detail(id)` (`setQueryData`) + `supplies.all`, `items.all` |
| Eliminar insumo/envase | `useSupplies.deleteMutation`, `usePackagingSupply.deleteMutation` | `supplies.all`, `items.all` |
| Ajustar lote | `useAdjustLot.adjustMutation` | `supplies.all`, `items.all` (+ `supplies.lots(itemId)` vía `useLots.refresh`) |
| Registrar ingreso de mercadería | `useSupplyEntryPage.createMutation` | `supplyEntries.all`, `supplies.all`, `items.all` |
| Actualizar ingreso de mercadería | `useSupplyEntryDetail.updateMutation` | `supplyEntries.detail(id)` (`setQueryData` con respuesta cruda) + `supplyEntries.all`, `supplies.all`, `items.all` |
| Anular ingreso | `useSupplyEntryDetail.annulMutation` | `supplyEntries.all`, `supplies.all`, `items.all` |
| Crear fórmula (BOM) | `useBomPage.createBom` | `boms.all`, `items.all` |
| Editar fórmula (BOM) | `useBomEdit.saveBom` | `boms.all`, `items.all` |
| Planificar cocción | `useProductionsIncompletePage.planProduction` | `cookings.all`, `supplies.all`, `items.all` |
| Ejecutar cocción | `useProductionsIncompletePage.executeProduction`, `useProductionOrderDetailPage.executeMutation` | `cookings.all`, `supplies.all`, `items.all` |
| Cancelar cocción | `useProductionsIncompletePage.cancelProductionMutation`, `useProductionOrderDetailPage.cancelMutation` | `cookings.all`, `supplies.all`, `items.all` |
| Descartar cocción | `useProductionHistoryPage.discardMutation`, `useProductionOrderDetailPage.discardMutation` | `cookings.all`, `supplies.all`, `items.all` |
| Actualizar orden de producción | `useProductionOrderDetailPage.updateMutation` | `cookings.all`, `supplies.all`, `items.all` |
| Crear marca | `useBrandsPage.createBrand` | `brands.all` |
| Actualizar marca | `useBrandDetail.updateBrand` | `brands.detail(id)` (`setQueryData`) + `brands.all` |
| Eliminar marca | `useBrandDetail.removeBrand` | `brands.all` |
| Crear proveedor (quick create) | `supply-entry/useSuppliers.createMutation` | `suppliers.all` |
| Crear/actualizar proveedor desde listado | `useSuppliersPage.saveSupplierMutation` | `suppliers.all` |
| Actualizar proveedor | `useSupplierDetail.updateSupplier` | `suppliers.detail(id)` (`setQueryData`) + `suppliers.all` |
| Eliminar proveedor | `useSupplierDetail.removeSupplier` | `suppliers.all` |
| Cambiar contraseña | `useChangePassword` | ninguna (no alimenta queries) |
| Marcar/descartar notificación | `useNotifications` (`markRead`, `markAllRead`, `dismiss`) | `notifications.all` |
| Cualquier mutación sobre entidad auditada | — | `auditLogs.entity(entityType, entityId)` |

**Invariantes detrás de la tabla:**

1. Toda mutación que altere **cantidades** invalida `items.all` **y** `supplies.all`.
   Es lo que mantiene el stock global coherente entre inventario y producción.
2. Toda mutación de un **catálogo compartido** invalida su namespace e `items.all`
   (una marca nueva cambia el selector de insumos; una fórmula nueva cambia los
   ítems fabricables).
3. Cuando el `id` del recurso es conocido, `setQueryData` actualiza el detalle de
   inmediato **y** se invalida el namespace para reconciliar con el servidor. Lo
   uno no reemplaza al otro.
4. Si la mutación no alimenta ninguna query, no invalida nada. Invalidar "por las
   dudas" genera refetches innecesarios.
5. Las mutaciones optimistas (notificaciones) hacen rollback en `onError` con el
   snapshot de `onMutate`; el componente nunca ve un `await` de red.

### 5.5 Anti-patrones prohibidos

| Anti-patrón | Reemplazo |
|---|---|
| `useState` + `useEffect` para fetch | `useQuery` |
| Copiar `query.data` a `useState` | leer `query.data` en render |
| `queryKey` literal (`['supplies', id]`) | `queryKeys.supplies.detail(id)` |
| Refetch manual tras mutación (contador, `window.location.reload`) | `onSuccess` + `invalidateQueries` |
| `QueryClient` propio en una feature | `src/lib/react-query.js` |
| Caché manual (`cachedRequest`, `let cache = {}`) | cache de TanStack Query |
| `await service` dentro del componente | `useMutation` en un hook |

---

## 6. `useEffect`: qué está prohibido

`useEffect` **no** es una herramienta de sincronización de datos ni de estado.
Sólo se permite para suscribirse a sistemas externos a React (listeners de
`window`/`document`, `IntersectionObserver`, timers, medición de DOM), siempre con
su función de cleanup.

| Prohibido | Reemplazo |
|---|---|
| Fetch o llamada HTTP (`setState` + `useEffect`) | `useQuery` / `useMutation` |
| Sincronizar estado derivado (`useEffect(() => setX(prop), [prop])`) | calcular en render o `useMemo` |
| Resetear el formulario cuando cambian props/datos | `values` de React Hook Form, o remount declarativo con `key` |
| Inicializar estado con un cálculo caro | `useState(() => init())` (inicializador perezoso) |
| Reaccionar a una interacción del usuario | lógica directa en el event handler |
| Mantener dos estados sincronizados | un único estado, derivar el resto |
| Refrescar datos tras guardar | `onSuccess` del mutation |

**Señal de alarma:** si el `useEffect` escribe estado que se calcula a partir de
props u otro estado, sobra. Es el patrón que dispara `react-hooks/set-state-in-effect`.

---

## 7. Estado: qué va dónde

| Tipo de estado | Herramienta |
|---|---|
| Estado del servidor (API) | TanStack Query |
| Estado local de UI (modal abierto, tab activo) | `useState` |
| Estado de formulario | React Hook Form + Zod |
| Estado de URL (filtros, paginación) | search params del router |
| Estado global de sesión | Context + Provider (`features/auth`) |

No se agrega una librería de estado global sin decisión explícita del equipo.

---

## 8. Cumplimiento

### 8.1 Verificado por lint

Estas convenciones no dependen de la revisión manual: `pnpm run lint` falla si se
violan. Reglas activas en `eslint.config.js`:

| Frontera | Regla | Qué rechaza |
|---|---|---|
| §3 capa HTTP | `no-restricted-imports` + `no-restricted-syntax` | `axios` (y subpaths), `@/lib/api/{privateClient,publicClient,httpClient}` — tanto en `import` estático como en `import()` — fuera de `src/lib/api/**` y `src/features/**/services/**` |
| §4 barrels | `no-restricted-imports` + `no-restricted-syntax` | import profundo (`hooks`, `services`, `components`, `pages`, `dto`, `utils`, `schemas`), estático o dinámico, a un feature distinto del barrel |
| §5.2 query keys | `no-restricted-syntax` | `queryKey: ['x']` / `` [`x`] `` y `setQueryData(['x'], ...)` / `getQueryData(['x'])` con key literal |
| §2 / §6 | `react-hooks` + `react-refresh` | `set-state-in-effect`, impureza, archivos que mezclan componentes con exports que no lo son |

**Excepción única:** `src/app/routes/**` puede hacer `import()` a páginas de feature
(`@/features/**/pages/*`) para preservar el code-splitting por ruta (§4 regla 3).
En cualquier otro archivo, ese mismo `import()` es error. El import **estático**
de una página sigue prohibido incluso en el router: rompería el code-splitting.

El mensaje de cada error explica el reemplazo correcto, así que el propio fallo
del lint es también la documentación.

**Tres trampas de implementación** (verificadas empíricamente, no supuestas):

1. En ESLint 9 el matcher de `no-restricted-imports` trata `*` como «no cruza `/`»
   y **no** expande llaves: `@/features/*/{hooks,services}/*` no matchea nada.
   Cada carpeta interna necesita su patrón con `**`.
2. `no-restricted-imports` sólo inspecciona `import`/`export` estáticos. El
   `import()` dinámico (usado por el router) necesita selectores de
   `no-restricted-syntax` sobre `ImportExpression`, y como esos selectores no
   heredan los patrones glob, los subpaths (`privateClient.js`, `axios/dist/…`)
   requieren regex propios.
3. `setQueryData(['x'], ...)` pasa la key **posicional**, no como propiedad
   `queryKey`. Sin su propio selector, la forma más común del anti-patrón pasaba
   sin error.

Cambiar estas reglas exige volver a comprobar que cada una **siga disparando**:
una regla que no matchea es peor que no tenerla, porque da confianza falsa.
