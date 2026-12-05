import { ENDPOINTS } from '@/lib/api/endpoints'
import privateClient from '@/lib/api/privateClient'

/**
 * Servicio del módulo de barriles.
 * `catalog` es uno de: "states", "locations", "capacities".
 */
export const kegService = {
  getCatalog: async (catalog) => {
    const response = await privateClient.get(ENDPOINTS.KEGS.CONFIG(catalog))
    return response.data
  },

  createCatalogEntry: async (catalog, data) => {
    const response = await privateClient.post(ENDPOINTS.KEGS.CONFIG(catalog), data)
    return response.data
  },

  updateCatalogEntry: async (catalog, id, data) => {
    const response = await privateClient.put(ENDPOINTS.KEGS.CONFIG_ENTRY(catalog, id), data)
    return response.data
  },

  deleteCatalogEntry: async (catalog, id) => {
    await privateClient.delete(ENDPOINTS.KEGS.CONFIG_ENTRY(catalog, id))
  },

  getFillableLots: async () => {
    const response = await privateClient.get(ENDPOINTS.KEGS.FILLABLE_LOTS)
    return response.data
  },

  fill: async (data) => {
    const response = await privateClient.post(ENDPOINTS.KEGS.FILL, data)
    return response.data
  },
}
