import { ENDPOINTS } from "@/lib/api/endpoints"
import privateClient from "@/lib/api/privateClient"

export const recipeService = {
  getPaginated: async ({ page = 1, pageSize = 20, q, status = "active" } = {}) => {
    const params = { page, page_size: pageSize, status }
    if (q) params.q = q
    const response = await privateClient.get(ENDPOINTS.RECIPES.GET_PAGINATED, { params })
    return response.data
  },

  getOptions: async ({
    availableForNewRecipe = false,
    includeInactiveIngredients = false,
  } = {}) => {
    const params = {}
    if (availableForNewRecipe) params.available_for_new_recipe = true
    if (includeInactiveIngredients) params.include_inactive_ingredients = true
    const response = await privateClient.get(ENDPOINTS.RECIPES.GET_OPTIONS, { params })
    return response.data
  },

  getById: async (id) => {
    const response = await privateClient.get(ENDPOINTS.RECIPES.GET_BY_ID(id))
    return response.data
  },

  create: async (data) => {
    const response = await privateClient.post(ENDPOINTS.RECIPES.CREATE, data)
    return response.data
  },

  update: async (id, data) => {
    const response = await privateClient.put(ENDPOINTS.RECIPES.UPDATE(id), data)
    return response.data
  },

  deactivate: async (id) => {
    await privateClient.delete(ENDPOINTS.RECIPES.DELETE(id))
  },
}
