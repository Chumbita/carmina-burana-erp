import { useMemo, useState } from "react";
import { NotebookText, Pencil, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { EntityDetailPage } from "@/components/shared/detail-page/EntityDetailPage";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/Table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import { formatDecimal } from "@/lib/utils/formatters";

import { RecipeCreateForm } from "../components/RecipeCreateForm";
import { useRecipeDetailPage } from "../hooks/useRecipeDetailPage";
import { useRecipeForm } from "../hooks/useRecipeForm";
import { useRecipeFormOptions } from "../hooks/useRecipeFormOptions";
import {
  formatRecipeDate,
  getRecipeIngredientGroup,
  getRecipeStatusLabel,
  RECIPE_INGREDIENT_GROUPS,
} from "../dto/recipe.dto";

function recipeVolumeInLiters(quantity, volumeUomSymbol) {
  const numericQuantity = Number(quantity);
  return volumeUomSymbol?.trim().toLowerCase() === "ml"
    ? numericQuantity / 1000
    : numericQuantity;
}

function RecipeIngredients({ ingredients, items, loading, error }) {
  const categoryByItemId = new Map(
    items.map((item) => [Number(item.item_id), item.category]),
  );
  const groups = RECIPE_INGREDIENT_GROUPS.map((group) => ({
    ...group,
    ingredients: ingredients.filter(
      (line) =>
        getRecipeIngredientGroup(
          categoryByItemId.get(Number(line.ingredient_item_id)),
        ) === group.id,
    ),
  }));

  return (
    <section className="flex flex-col gap-4">
      <header className="flex items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">
            Ingredientes agrupados por categoría para el rendimiento de
            referencia.
          </p>
        </div>
        <Badge variant="secondary">{ingredients.length} ingredientes</Badge>
      </header>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          No se pudieron cargar las categorías de los ingredientes.
        </p>
      )}
      {loading ? (
        <Card>
          <CardContent className="py-6 text-sm text-muted-foreground">
            Cargando categorías de ingredientes…
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {groups.map((group) => (
            <Card key={group.id} className="min-w-0 overflow-hidden gap-4">
              <CardHeader className="flex items-center justify-between gap-3">
                <CardTitle>{group.label}</CardTitle>
                <Badge className="w-8 h-8 text-s<" variant="outline">
                  {group.ingredients.length}
                </Badge>
              </CardHeader>
              <CardContent>
                {group.ingredients.length === 0 ? (
                  <p className="rounded-md border border-dashed px-3 py-4 text-center text-xs text-muted-foreground">
                    Sin ingredientes en esta categoría.
                  </p>
                ) : (
                  <Table>
                    <TableHeader className="bg-gray-100">
                      <TableRow>
                        <TableHead>Ingrediente</TableHead>
                        <TableHead className="text-right">Cantidad</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {group.ingredients.map((line) => (
                        <TableRow
                          key={
                            line.id ??
                            `${line.ingredient_item_id}-${line.uom_id}`
                          }
                        >
                          <TableCell className="font-medium">
                            {line.ingredient_item_name}
                          </TableCell>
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
  );
}

export default function RecipeDetailPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("ingredients");
  const page = useRecipeDetailPage();
  const options = useRecipeFormOptions(true, {
    includeInactiveIngredients: !page.editMode,
  });
  const literUom = options.volumeUoms.find((uom) => uom.symbol === "L");
  const recipeForForm = useMemo(() => {
    if (!page.recipe) return page.recipe;

    return {
      ...page.recipe,
      reference_quantity: recipeVolumeInLiters(
        page.recipe.reference_quantity,
        page.recipe.volume_uom_symbol,
      ),
      expected_quantity: recipeVolumeInLiters(
        page.recipe.expected_quantity,
        page.recipe.volume_uom_symbol,
      ),
      volume_uom_id: literUom?.id ?? page.recipe.volume_uom_id,
    };
  }, [page.recipe, literUom?.id]);
  const formHook = useRecipeForm({
    recipe: recipeForForm,
    onSubmit: page.saveRecipe,
  });

  if (page.loading) {
    return (
      <div className="p-6 text-sm text-muted-foreground">Cargando receta…</div>
    );
  }
  if (page.error || !page.recipe) {
    return (
      <div className="flex flex-col gap-4 p-6">
        <p role="alert" className="text-sm text-destructive">
          No se pudo cargar la receta.
        </p>
        <Button
          variant="outline"
          onClick={() => navigate("/produccion/recetas")}
        >
          Volver a recetas
        </Button>
      </div>
    );
  }

  const recipe = page.recipe;

  return (
    <EntityDetailPage>
      <div className="lg:col-span-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <EntityDetailPage.Header
          name={recipe.beer_name}
          onBack={() => navigate("/produccion/recetas")}
          backLabel="Volver a recetas"
        />
        <EntityDetailPage.Actions>
          <Badge
            className="border-emerald-600 bg-emerald-600 text-white"
            variant="outline"
          >
            {getRecipeStatusLabel(recipe.is_active)}
          </Badge>
          {!page.editMode && recipe.is_active && (
            <>
              <Button variant="outline" onClick={page.startEditing}>
                <Pencil data-icon="inline-start" /> Editar
              </Button>
              <Button
                variant="destructive"
                onClick={() => page.setDeactivateOpen(true)}
              >
                <Trash2 data-icon="inline-start" /> Descontinuar
              </Button>
            </>
          )}
        </EntityDetailPage.Actions>
      </div>

      <EntityDetailPage.Sidebar
        icon={<NotebookText className="size-10 text-muted-foreground" />}
      >
        <EntityDetailPage.Sidebar.Row label="Versión" value={recipe.version} />
        <EntityDetailPage.Sidebar.Row
          label="Rendimiento teórico"
          value={`${formatDecimal(recipeVolumeInLiters(recipe.reference_quantity, recipe.volume_uom_symbol))} L`}
        />
        <EntityDetailPage.Sidebar.Row
          label="Rendimiento neto"
          value={`${formatDecimal(recipeVolumeInLiters(recipe.expected_quantity, recipe.volume_uom_symbol))} L`}
        />
        <EntityDetailPage.Sidebar.Row
          label="Vigente desde"
          value={formatRecipeDate(recipe.valid_from)}
        />
        {recipe.is_active !== true && (
          <EntityDetailPage.Sidebar.Row
            label="Vigente hasta"
            value={formatRecipeDate(recipe.valid_to)}
          />
        )}
        <EntityDetailPage.Sidebar.Row
          label="Estado"
          value={getRecipeStatusLabel(recipe.is_active)}
        />
        <EntityDetailPage.Sidebar.Row
          label="Ingredientes"
          value={recipe.ingredients?.length ?? 0}
        />
      </EntityDetailPage.Sidebar>

      <EntityDetailPage.Content>
        {page.editMode ? (
          <RecipeCreateForm
            formHook={formHook}
            options={options}
            onCancel={page.cancelEditing}
            saving={page.saving}
            submitLabel="Guardar"
            isEditing
            initialIngredients={recipe.ingredients ?? []}
          />
        ) : (
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList variant="line">
              <TabsTrigger value="ingredients" className="cursor-pointer">
                Ingredientes
              </TabsTrigger>
              <TabsTrigger value="ipcs" className="cursor-pointer">
                IPCs
              </TabsTrigger>
            </TabsList>
            <div className="pt-4">
              {activeTab === "ingredients" && (
                <RecipeIngredients
                  ingredients={recipe.ingredients ?? []}
                  items={options.items}
                  loading={options.loading}
                  error={options.error}
                />
              )}
              {activeTab === "ipcs" && <div aria-label="Sección de IPCs" />}
            </div>
          </Tabs>
        )}
      </EntityDetailPage.Content>

      <EntityDetailPage.History>
        <p className="text-sm text-muted-foreground">
          El historial de la receta estará disponible próximamente.
        </p>
      </EntityDetailPage.History>

      <Dialog
        open={page.deactivateOpen}
        onOpenChange={(open) => page.setDeactivateOpen(open)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Descontinuar receta</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            La receta dejará de estar activa. Su información y versión se
            conservarán.
          </p>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => page.setDeactivateOpen(false)}
              disabled={page.deactivating}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={page.deactivateRecipe}
              disabled={page.deactivating}
            >
              {page.deactivating ? "Confirmando..." : "Confirmar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </EntityDetailPage>
  );
}
