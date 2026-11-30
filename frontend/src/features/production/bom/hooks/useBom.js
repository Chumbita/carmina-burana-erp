import { useQuery } from "@tanstack/react-query"

import { bomService } from "@/lib/api/bomService"
import { queryKeys } from "@/lib/query-keys"

/**
 * Detalle de una fórmula (BOM).
 * `refetchOnWindowFocus: false` evita pisar la edición en curso: este detalle
 * alimenta el formulario editable de líneas de la receta.
 */
export function useBom(id) {
  const bomQuery = useQuery({
    queryKey: queryKeys.boms.detail(id),
    queryFn: () => bomService.getById(id),
    enabled: Boolean(id),
    refetchOnWindowFocus: false,
  })

  return {
    bom: bomQuery.data ?? null,
    loading: bomQuery.isPending,
    error: bomQuery.error ?? null,
  }
}
