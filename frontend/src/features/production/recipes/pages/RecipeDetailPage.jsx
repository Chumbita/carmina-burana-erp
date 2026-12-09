import { ArrowLeft, Pencil, Trash2 } from "lucide-react"
import { useNavigate } from "react-router-dom"

import { Badge } from "@/components/ui/Badge"
import { Button } from "@/components/ui/Button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/Table"
import { formatDecimal } from "@/lib/utils/formatters"

import { RecipeForm } from "../components/RecipeForm"
import { useRecipeDetailPage } from "../hooks/useRecipeDetailPage"
import { useRecipeForm } from "../hooks/useRecipeForm"
import { useRecipeFormOptions } from "../hooks/useRecipeFormOptions"
import {
  formatRecipeDate,
  getRecipeIngredientGroup,
  getRecipeStatusLabel,
  RECIPE_INGREDIENT_GROUPS,
} from "../dto/recipe.dto"

function RecipeInformation({ recipe }) {
  const yields = [
    {
      label: "Rendimiento teórico",
      value: `${formatDecimal(recipe.reference_quantity)} ${recipe.volume_uom_symbol}`,
      description: "Volumen de referencia",
    },
    {
      label: "Rendimiento neto",
      value: `${formatDecimal(recipe.expected_quantity)} ${recipe.volume_uom_symbol}`,
      description: "Volumen esperado",
    },
  ]
  const details = [
    ["Versión", recipe.version],
    ["Vigente desde", formatRecipeDate(recipe.valid_from)],
    ["Vigente hasta", formatRecipeDate(recipe.valid_to)],
    ["Registrada", formatRecipeDate(recipe.created_at)],
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle>Resumen de la receta</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <div className="grid grid-cols-2 gap-3">
          {yields.map((yieldInfo) => (
            <div key={yieldInfo.label} className="rounded-lg border bg-muted/30 p-3">
              <p className="text-xs font-medium text-muted-foreground">{yieldInfo.label}</p>
              <p className="mt-1 text-lg font-semibold tabular-nums">{yieldInfo.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{yieldInfo.description}</p>
            </div>
          ))}
        </div>
        <dl className="grid gap-3">
          {details.map(([label, value]) => (
            <div key={label} className="flex items-center justify-between gap-3 border-b pb-2 last:border-0 last:pb-0">
              <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
              <dd className="text-sm font-medium text-right">{value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  )
}

function RecipeIngredients({ ingredients, items, loading, error }) {
  const categoryByItemId = new Map(
    items.map((item) => [Number(item.item_id), item.category]),
  )
  const groups = RECIPE_INGREDIENT_GROUPS.map((group) => ({
    ...group,
    ingredients: ingredients.filter((line) =>
      getRecipeIngredientGroup(categoryByItemId.get(Number(line.ingredient_item_id))) === group.id,
    ),
  }))

  return (
    <section className="flex flex-col gap-4">
      <header className="flex items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Insumos de la receta</h2>
          <p className="text-sm text-muted-foreground">
            Ingredientes agrupados por categoría para el rendimiento de referencia.
          </p>
        </div>
        <Badge variant="secondary">{ingredients.length} insumos</Badge>
      </header>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          No se pudieron cargar las categorías de los insumos.
        </p>
      )}
      {loading ? (
        <Card>
          <CardContent className="py-6 text-sm text-muted-foreground">
            Cargando categorías de insumos…
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {groups.map((group) => (
            <Card key={group.id} className="min-w-0 overflow-hidden">
              <CardHeader className="flex-row items-center justify-between gap-3">
                <CardTitle>{group.label}</CardTitle>
                <Badge variant="outline">{group.ingredients.length}</Badge>
              </CardHeader>
              <CardContent>
                {group.ingredients.length === 0 ? (
                  <p className="rounded-md border border-dashed px-3 py-4 text-center text-xs text-muted-foreground">
                    Sin insumos en esta categoría.
                  </p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Insumo</TableHead>
                        <TableHead className="text-right">Cantidad</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {group.ingredients.map((line) => (
                        <TableRow key={line.id ?? `${line.ingredient_item_id}-${line.uom_id}`}>
                          <TableCell className="font-medium">{line.ingredient_item_name}</TableCell>
                          <TableCell className="text-right tabular-nums">
                            {formatDecimal(line.quantity)} {line.uom_symbol}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  )
}

function RecipeMeasurementsPlaceholder() {
  return (
    <Card className="border-dashed bg-muted/20">
      <CardHeader className="flex-row items-center justify-between gap-3">
        <CardTitle>Mediciones</CardTitle>
        <Badge variant="outline">Próxima iteración</Badge>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          La gestión de mediciones de elaboración se incorporará en una próxima iteración.
        </p>
      </CardContent>
    </Card>
  )
}

export default function RecipeDetailPage() {
  const navigate = useNavigate()
  const page = useRecipeDetailPage()
  const options = useRecipeFormOptions(true, {
    includeInactiveIngredients: !page.editMode,
  })
  const formHook = useRecipeForm({ recipe: page.recipe, onSubmit: page.saveRecipe })

  if (page.loading) {
    return <div className="p-6 text-sm text-muted-foreground">Cargando receta…</div>
  }
  if (page.error || !page.recipe) {
    return (
      <div className="flex flex-col gap-4 p-6">
        <p role="alert" className="text-sm text-destructive">No se pudo cargar la receta.</p>
        <Button variant="outline" onClick={() => navigate("/produccion/recetas")}>Volver a recetas</Button>
      </div>
    )
  }

  const recipe = page.recipe

  return (
    <div className="flex flex-col gap-5 p-4 md:p-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <Button variant="outline" size="icon" aria-label="Volver a recetas" onClick={() => navigate("/produccion/recetas")}>
            <ArrowLeft className="size-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-semibold">{recipe.beer_name}</h1>
            <p className="text-sm text-muted-foreground">
              Detalle de la receta · versión {recipe.version}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant={recipe.is_active ? "default" : "secondary"}>
            {getRecipeStatusLabel(recipe.is_active)}
          </Badge>
          {!page.editMode && recipe.is_active && (
            <>
              <Button variant="outline" onClick={page.startEditing}>
                <Pencil data-icon="inline-start" /> Editar
              </Button>
              <Button variant="destructive" onClick={() => page.setDeactivateOpen(true)}>
                <Trash2 data-icon="inline-start" /> Descontinuar
              </Button>
            </>
          )}
        </div>
      </header>

      {page.editMode ? (
        <RecipeForm
          formHook={formHook}
          options={options}
          onCancel={page.cancelEditing}
          saving={page.saving}
          submitLabel="Guardar nueva versión"
          isEditing
        />
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(18rem,1fr)]">
          <div className="flex min-w-0 flex-col gap-5">
            <RecipeIngredients
              ingredients={recipe.ingredients ?? []}
              items={options.items}
              loading={options.loading}
              error={options.error}
            />
            <RecipeMeasurementsPlaceholder />
          </div>
          <RecipeInformation recipe={recipe} />
        </div>
      )}

      <Dialog open={page.deactivateOpen} onOpenChange={(open) => page.setDeactivateOpen(open)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Descontinuar receta</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            La receta dejará de estar activa. Su información y versión se conservarán.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => page.setDeactivateOpen(false)} disabled={page.deactivating}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={page.deactivateRecipe} disabled={page.deactivating}>
              {page.deactivating ? "Descontinuando…" : "Confirmar descontinuación"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
