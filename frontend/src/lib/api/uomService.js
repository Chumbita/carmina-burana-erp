import { ENDPOINTS } from '@/lib/api/endpoints'
import privateClient from '@/lib/api/privateClient'

/**
 * Servicio de unidades de medida.
 * Función HTTP pura: el cache y la deduplicación los gestiona TanStack Query
 * (ver `useUoms`).
 */
export const uomService = {
  getOptions: async () => {
    const response = await privateClient.get(ENDPOINTS.UOMS.GET_OPTIONS)
    return response.data
  },
}
