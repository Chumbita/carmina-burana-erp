import { useQuery } from "@tanstack/react-query"

import { itemService } from "@/lib/api/itemService"
import { recipeService } from "@/lib/api/recipeService"
import { queryKeys } from "@/lib/query-keys"

export function useRecipeFormOptions(enabled = true) {
  const recipeOptionsQuery = useQuery({
    queryKey: queryKeys.recipes.options(),
    queryFn: recipeService.getOptions,
    enabled,
  })
  const itemsQuery = useQuery({
    queryKey: queryKeys.items.options(),
    queryFn: itemService.getOptions,
    enabled,
  })

  return {
    beers: recipeOptionsQuery.data?.beers ?? [],
    volumeUoms: recipeOptionsQuery.data?.volume_uoms ?? [],
    items: itemsQuery.data ?? [],
    loading: recipeOptionsQuery.isPending || itemsQuery.isPending,
    error: recipeOptionsQuery.error ?? itemsQuery.error ?? null,
  }
}
