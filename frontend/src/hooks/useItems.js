import { useQuery } from "@tanstack/react-query";

import { itemService } from "@/lib/api/itemService";
import { queryKeys } from "@/lib/query-keys";

const EMPTY_MANUFACTURABLE = { manufacturableItems: [] };

/**
 * useItems - Catálogo base de ítems (compartido por supplies, inputs y
 * products). El cache y la deduplicación los gestiona TanStack Query.
 */
export function useItems() {
  const query = useQuery({
    queryKey: queryKeys.items.options(),
    queryFn: () => itemService.getOptions(),
  });

  return {
    items: query.data ?? [],
    loading: query.isPending,
    error: query.error ?? null,
  };
}

/**
 * useManufacturableItems - Ítems fabricables con sus BOMs.
 * Mantiene la firma previa: las opciones se expanden en la raíz del objeto
 * retornado (`manufacturableItems`) junto a `loading`, `error` y `refetch`.
 */
export function useManufacturableItems() {
  const query = useQuery({
    queryKey: queryKeys.items.manufacturable(),
    queryFn: () => itemService.getManufacturableItems(),
  });

  return {
    ...(query.data ?? EMPTY_MANUFACTURABLE),
    loading: query.isPending,
    error: query.error ?? null,
    refetch: query.refetch,
  };
}
