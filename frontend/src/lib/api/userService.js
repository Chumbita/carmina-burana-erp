import privateClient from "@/lib/api/privateClient"
import { ENDPOINTS } from "@/lib/api/endpoints"

export const userService = {
  getAll: async () => {
    const response = await privateClient.get(ENDPOINTS.USER.GET_ALL)
    const payload = response.data

    return Array.isArray(payload) ? payload : payload?.data || []
  },

  changePassword: async (payload) => {
    try {
      const response = await privateClient.patch(
        ENDPOINTS.USER.CHANGE_PASSWORD,
        payload,
      )

      return response.data
    } catch (error) {
      throw new Error(error.response?.data?.detail)
    }
  },
}
