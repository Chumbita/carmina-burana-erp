import { ENDPOINTS } from "@/lib/api/endpoints"
import privateClient from "@/lib/api/privateClient"

/**
 * Servicio HTTP de envases.
 * Funciones puras: el cache, la deduplicación y la invalidación los gestiona
 * TanStack Query en los hooks de la feature.
 */
export const packagingSupplyService = {
  getById: async (id) => {
    const response = await privateClient.get(ENDPOINTS.PACKAGING_SUPPLIES.GET_BY_ID(id))
    return response.data
  },

  create: async (data) => {
    const response = await privateClient.post(ENDPOINTS.PACKAGING_SUPPLIES.CREATE, data)
    return response.data
  },

  patch: async (id, data) => {
    const response = await privateClient.patch(ENDPOINTS.PACKAGING_SUPPLIES.PATCH(id), data)
    return response.data
  },

  delete: async (id) => {
    const response = await privateClient.delete(ENDPOINTS.PACKAGING_SUPPLIES.DELETE(id))
    return response.data
  },
}
