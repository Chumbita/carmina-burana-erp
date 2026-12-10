import { useQuery } from "@tanstack/react-query";

import { recipeService } from "@/lib/api/recipeService";
import { queryKeys } from "@/lib/query-keys";

export function useRecipeFormOptions(
  enabled = true,
  { availableForNewRecipe = false, includeInactiveIngredients = false } = {},
) {
  const optionsParams = { availableForNewRecipe, includeInactiveIngredients };
  const recipeOptionsQuery = useQuery({
    queryKey: queryKeys.recipes.options(optionsParams),
    queryFn: () => recipeService.getOptions(optionsParams),
    enabled,
  });
  return {
    beers: recipeOptionsQuery.data?.beers ?? [],
    volumeUoms: recipeOptionsQuery.data?.volume_uoms ?? [],
    items: recipeOptionsQuery.data?.ingredients ?? [],
    loading: recipeOptionsQuery.isPending,
    error: recipeOptionsQuery.error ?? null,
  };
}
