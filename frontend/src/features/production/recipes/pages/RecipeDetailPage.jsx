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
import { formatRecipeDate, getRecipeStatusLabel } from "../dto/recipe.dto"

function RecipeInformation({ recipe }) {
  const details = [
    ["Versión", recipe.version],
    ["Estado", getRecipeStatusLabel(recipe.is_active)],
    ["Rendimiento de referencia", `${formatDecimal(recipe.reference_quantity)} ${recipe.volume_uom_symbol}`],
    ["Rendimiento esperado", `${formatDecimal(recipe.expected_quantity)} ${recipe.volume_uom_symbol}`],
    ["Vigente desde", formatRecipeDate(recipe.valid_from)],
    ["Vigente hasta", formatRecipeDate(recipe.valid_to)],
    ["Registrada", formatRecipeDate(recipe.created_at)],
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle>Datos de la receta</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {details.map(([label, value]) => (
          <div key={label} className="flex flex-col gap-1">
            <span className="text-xs font-medium text-muted-foreground">{label}</span>
            <span className="text-sm">{value}</span>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

function RecipeIngredients({ ingredients }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Ingredientes</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Insumo</TableHead>
              <TableHead className="text-right">Cantidad</TableHead>
              <TableHead>Unidad</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ingredients.map((line) => (
              <TableRow key={line.id ?? `${line.ingredient_item_id}-${line.uom_id}`}>
                <TableCell>{line.ingredient_item_name}</TableCell>
                <TableCell className="text-right">{formatDecimal(line.quantity)}</TableCell>
                <TableCell>{line.uom_symbol}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

function RecipeMeasurements({ measurements }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Mediciones</CardTitle>
      </CardHeader>
      <CardContent>
        {measurements.length === 0 ? (
          <p className="text-sm text-muted-foreground">Esta receta no registra mediciones.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Medición</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead>Unidad</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {measurements.map((measurement) => (
                <TableRow key={measurement.id ?? `${measurement.name}-${measurement.unit}`}>
                  <TableCell>{measurement.name}</TableCell>
                  <TableCell className="text-right">{formatDecimal(measurement.value)}</TableCell>
                  <TableCell>{measurement.unit}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}

export default function RecipeDetailPage() {
  const navigate = useNavigate()
  const page = useRecipeDetailPage()
  const options = useRecipeFormOptions(page.editMode)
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
        <>
          <RecipeInformation recipe={recipe} />
          <RecipeIngredients ingredients={recipe.ingredients ?? []} />
          <RecipeMeasurements measurements={recipe.measurements ?? []} />
        </>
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
