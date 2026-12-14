import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";

import { useNotification } from "@/components/shared/notifications/useNotification";
import { recipeService } from "@/lib/api/recipeService";
import { queryKeys } from "@/lib/query-keys";

import { useRecipe } from "./useRecipe";

export function useRecipeDetailPage() {
  const { recipeId } = useParams();
  const navigate = useNavigate();
  const notify = useNotification();
  const queryClient = useQueryClient();
  const { recipe, loading, error } = useRecipe(recipeId);
  const [editMode, setEditMode] = useState(false);
  const [deactivateOpen, setDeactivateOpen] = useState(false);

  const updateMutation = useMutation({
    mutationFn: (payload) => recipeService.update(recipeId, payload),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.recipes.all }),
  });
  const deactivateMutation = useMutation({
    mutationFn: () => recipeService.deactivate(recipeId),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.recipes.all }),
  });

  async function saveRecipe(payload) {
    try {
      const successor = await updateMutation.mutateAsync(payload);
      setEditMode(false);
      notify.success("Se creó una nueva versión de la receta");
      navigate(`/produccion/recetas/${successor.id}`, { replace: true });
    } catch (saveError) {
      notify.error(
        saveError.response?.data?.detail || "No se pudo actualizar la receta",
      );
      throw saveError;
    }
  }

  async function deactivateRecipe() {
    try {
      await deactivateMutation.mutateAsync();
      setDeactivateOpen(false);
      notify.success("Receta descontinuada correctamente");
      navigate("/produccion/recetas", { replace: true });
    } catch (deactivateError) {
      notify.error(
        deactivateError.response?.data?.detail ||
          "No se pudo descontinuar la receta",
      );
    }
  }

  return {
    recipe,
    loading,
    error,
    editMode,
    saving: updateMutation.isPending,
    deactivating: deactivateMutation.isPending,
    deactivateOpen,
    setDeactivateOpen,
    startEditing: () => setEditMode(true),
    cancelEditing: () => setEditMode(false),
    saveRecipe,
    deactivateRecipe,
  };
}
