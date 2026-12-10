import { useQuery } from "@tanstack/react-query";

import { recipeService } from "@/lib/api/recipeService";
import { queryKeys } from "@/lib/query-keys";

export function useRecipe(recipeId) {
  const query = useQuery({
    queryKey: queryKeys.recipes.detail(recipeId),
    queryFn: () => recipeService.getById(recipeId),
    enabled: Boolean(recipeId),
    refetchOnWindowFocus: false,
  });

  return {
    recipe: query.data ?? null,
    loading: query.isPending,
    error: query.error ?? null,
  };
}
