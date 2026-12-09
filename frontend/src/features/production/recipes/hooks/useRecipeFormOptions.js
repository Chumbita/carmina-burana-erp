import { useQuery } from "@tanstack/react-query"

import { recipeService } from "@/lib/api/recipeService"
import { queryKeys } from "@/lib/query-keys"

export function useRecipeFormOptions(enabled = true) {
  const recipeOptionsQuery = useQuery({
    queryKey: queryKeys.recipes.options(),
    queryFn: recipeService.getOptions,
    enabled,
  })
  return {
    beers: recipeOptionsQuery.data?.beers ?? [],
    volumeUoms: recipeOptionsQuery.data?.volume_uoms ?? [],
    items: recipeOptionsQuery.data?.ingredients ?? [],
    loading: recipeOptionsQuery.isPending,
    error: recipeOptionsQuery.error ?? null,
  }
}
