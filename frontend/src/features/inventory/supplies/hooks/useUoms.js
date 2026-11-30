import { useQuery } from "@tanstack/react-query"

import { uomService } from "@/lib/api/uomService"
import { queryKeys } from "@/lib/query-keys"

const EMPTY_UOMS = []

/**
 * Unidades de medida para los selectores de insumos/envases.
 * El cache y la deduplicación los gestiona TanStack Query.
 */
export function useUoms() {
  const uomsQuery = useQuery({
    queryKey: queryKeys.uoms.options(),
    queryFn: () => uomService.getOptions(),
  })

  return {
    uoms: uomsQuery.data ?? EMPTY_UOMS,
    loading: uomsQuery.isPending,
    error: uomsQuery.error ?? null,
  }
}
