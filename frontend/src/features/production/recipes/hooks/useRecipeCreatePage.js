import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";

import { useNotification } from "@/components/shared/notifications/useNotification";
import { recipeService } from "@/lib/api/recipeService";
import { queryKeys } from "@/lib/query-keys";

export function useRecipeCreatePage() {
  const navigate = useNavigate();
  const notify = useNotification();
  const queryClient = useQueryClient();
  const createMutation = useMutation({
    mutationFn: recipeService.create,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.recipes.all }),
  });

  async function createRecipe(payload) {
    try {
      const recipe = await createMutation.mutateAsync(payload);
      notify.success("Receta creada correctamente");
      navigate(`/produccion/recetas/${recipe.id}`);
    } catch (error) {
      notify.error(
        error.response?.data?.detail || "No se pudo crear la receta",
      );
      throw error;
    }
  }

  return {
    saving: createMutation.isPending,
    createRecipe,
  };
}
