import { useCallback, useEffect, useState } from "react"
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "react-router-dom"

import { useNotification } from "@/components/shared/notifications/useNotification"
import { recipeService } from "@/lib/api/recipeService"
import { queryKeys } from "@/lib/query-keys"

const PAGE_SIZE = 20
const DEFAULT_STATUS = "active"

export function useRecipesPage() {
  const notify = useNotification()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [status, setStatus] = useState(DEFAULT_STATUS)
  const [page, setPage] = useState(1)
  const [createOpen, setCreateOpen] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 350)
    return () => clearTimeout(timer)
  }, [search])

  const queryParams = {
    page,
    pageSize: PAGE_SIZE,
    q: debouncedSearch || undefined,
    status,
  }
  const recipesQuery = useQuery({
    queryKey: queryKeys.recipes.list({ ...queryParams, q: queryParams.q ?? null }),
    queryFn: () => recipeService.getPaginated(queryParams),
    placeholderData: keepPreviousData,
  })

  const createMutation = useMutation({
    mutationFn: recipeService.create,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.recipes.all }),
  })

  const changeSearch = useCallback((value) => {
    setSearch(value)
    setPage(1)
  }, [])

  const changeStatus = useCallback((value) => {
    setStatus(value)
    setPage(1)
  }, [])

  const clearFilters = useCallback(() => {
    setSearch("")
    setStatus(DEFAULT_STATUS)
    setPage(1)
  }, [])

  const refresh = useCallback(() => {
    setPage(1)
    return queryClient.invalidateQueries({ queryKey: queryKeys.recipes.all })
  }, [queryClient])

  async function createRecipe(payload) {
    try {
      const recipe = await createMutation.mutateAsync(payload)
      await refresh()
      setCreateOpen(false)
      notify.success("Receta creada correctamente")
      navigate(`/produccion/recetas/${recipe.id}`)
    } catch (error) {
      notify.error(error.response?.data?.detail || "No se pudo crear la receta")
      throw error
    }
  }

  const data = recipesQuery.data
  const hasActiveFilters = Boolean(search.trim() || status !== DEFAULT_STATUS)

  return {
    data: data?.data ?? [],
    error: recipesQuery.error ?? null,
    loading: recipesQuery.isFetching,
    page,
    pageSize: PAGE_SIZE,
    totalItems: data?.pagination?.total_items ?? 0,
    totalPages: data?.pagination?.total_pages ?? 0,
    search,
    status,
    hasActiveFilters,
    hasRecords: hasActiveFilters || (data?.pagination?.total_items ?? 0) > 0,
    createOpen,
    saving: createMutation.isPending,
    setCreateOpen,
    changePage: setPage,
    changeSearch,
    changeStatus,
    clearFilters,
    createRecipe,
  }
}
