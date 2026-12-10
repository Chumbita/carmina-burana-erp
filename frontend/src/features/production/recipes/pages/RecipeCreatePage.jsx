import { useEffect } from "react";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/Button";

import { RecipeCreateForm } from "../components/RecipeCreateForm";
import { useRecipeCreatePage } from "../hooks/useRecipeCreatePage";
import { useRecipeForm } from "../hooks/useRecipeForm";
import { useRecipeFormOptions } from "../hooks/useRecipeFormOptions";

export default function RecipeCreatePage() {
  const navigate = useNavigate();
  const page = useRecipeCreatePage();
  const options = useRecipeFormOptions(true, { availableForNewRecipe: true });
  const formHook = useRecipeForm({
    onSubmit: page.createRecipe,
    allowEmptyIngredientRows: true,
  });
  const literUom = options.volumeUoms.find((uom) => uom.symbol === "L");
  const { getValues, setValue } = formHook;

  useEffect(() => {
    if (!literUom || getValues("volume_uom_id") === literUom.id) return;
    setValue("volume_uom_id", literUom.id);
  }, [getValues, literUom, setValue]);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 p-2 md:p-4">
      <header className="flex items-start gap-3">
        <Button
          variant="outline"
          size="icon"
          aria-label="Volver a recetas"
          onClick={() => navigate("/produccion/recetas")}
        >
          <ArrowLeft className="size-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-semibold">Nueva receta</h1>
          <p className="text-sm text-muted-foreground">
            Define el rendimiento y los insumos de esta versión de la receta.
          </p>
        </div>
      </header>

      {!options.loading && !literUom && (
        <p
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
        >
          No se encontró la unidad de volumen L para crear la receta.
        </p>
      )}

      <RecipeCreateForm
        formHook={formHook}
        options={options}
        onCancel={() => navigate("/produccion/recetas")}
        saving={page.saving}
        submitLabel="Crear receta"
      />
    </div>
  );
}
