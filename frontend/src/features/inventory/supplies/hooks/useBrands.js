import { useCallback } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"

import { brandService } from "@/lib/api/brandService"
import { queryKeys } from "@/lib/query-keys"

const EMPTY_BRANDS = []

const selectActiveBrands = (brands) => brands.filter((brand) => brand.is_active)

/**
 * Catálogo de marcas activas para los selectores de insumos/envases.
 * Comparte cache con la feature `brands` mediante `queryKeys.brands.lists()`;
 * el alta rápida solo necesita actualizar ese cache.
 */
export function useBrands() {
  const queryClient = useQueryClient()

  const brandsQuery = useQuery({
    queryKey: queryKeys.brands.lists(),
    queryFn: () => brandService.getAll(),
    select: selectActiveBrands,
  })

  const refresh = useCallback(
    () => queryClient.invalidateQueries({ queryKey: queryKeys.brands.lists() }),
    [queryClient]
  )

  const setBrands = useCallback(
    (updater) => {
      queryClient.setQueryData(queryKeys.brands.lists(), (previous) => {
        const list = previous ?? EMPTY_BRANDS
        return typeof updater === "function" ? updater(list) : updater
      })
    },
    [queryClient]
  )

  const addBrand = useCallback(
    (newBrand) => {
      if (!newBrand || newBrand.is_active === false) return
      queryClient.setQueryData(queryKeys.brands.lists(), (previous) => {
        const list = previous ?? EMPTY_BRANDS
        if (list.some((brand) => brand.id === newBrand.id)) return list
        return [...list, newBrand]
      })
    },
    [queryClient]
  )

  return {
    brands: brandsQuery.data ?? EMPTY_BRANDS,
    loading: brandsQuery.isPending,
    error: brandsQuery.error ?? null,
    refresh,
    addBrand,
    setBrands,
  }
}
