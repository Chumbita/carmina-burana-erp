# `src/components/ui` — primitivas de shadcn/ui

Componentes base generados por el CLI de shadcn (`npx shadcn add <componente>`),
adaptados al proyecto (JS, React 19 sin `forwardRef`, Tailwind v4).

## Convención de nombres

Todo el proyecto usa `PascalCase` para archivos de componentes, idéntico al
componente exportado (`Button.jsx`, `AlertDialog.jsx`, `TablePagination.jsx`).

### Excepción: archivos generados por el CLI

Dos archivos conservan el nombre en minúscula que emite `npx shadcn add`:

| Archivo | Exporta |
|---------|---------|
| `chart.jsx` | `ChartContainer`, `ChartTooltip`, `ChartTooltipContent` |
| `pagination.jsx` | `Pagination`, `PaginationContent`, `PaginationItem`, `PaginationLink`, `PaginationPrevious`, `PaginationNext`, `PaginationEllipsis` |

**Motivo:** el CLI escribe el archivo con ese nombre exacto. Renombrarlos obliga
a corregir el path en cada `shadcn add` y en cada actualización del componente.
Se acepta la excepción para no pelear con la herramienta; cualquier archivo nuevo
que no genere el CLI sigue `PascalCase`.

El alias `"utils": "@/lib/utils"` de `components.json` también es intocable:
mover `src/lib/utils.js` rompe las importaciones que inyecta el CLI.

## Consumo

Los consumidores importan por path absoluto con el alias `@/`:

```js
import { Button } from "@/components/ui/Button"
import { ChartContainer } from "@/components/ui/chart"
```
