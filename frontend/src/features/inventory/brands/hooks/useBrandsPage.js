import { useCallback, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { useNotification } from '@/components/shared/notifications/useNotification'
import { cleanBrand } from '../dto/brand.dto'
import { brandService } from '@/lib/api/brandService'
import { queryKeys } from '@/lib/query-keys'

const PAGE_SIZE = 20
const EMPTY_BRANDS = []

export function useBrandsPage() {
  const notify = useNotification()
  const queryClient = useQueryClient()
  const [searchTerm, setSearchTerm] = useState('')
  const [openForm, setOpenForm] = useState(false)
  const [page, setPage] = useState(1)

  const brandsQuery = useQuery({
    queryKey: queryKeys.brands.lists(),
    queryFn: () => brandService.getAll(),
  })

  const createBrand = useMutation({
    mutationFn: (data) => brandService.create(cleanBrand(data)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.brands.all })
    },
  })

  const brands = useMemo(() => brandsQuery.data ?? EMPTY_BRANDS, [brandsQuery.data])

  const filteredBrands = useMemo(() => {
    const term = searchTerm.trim().toLowerCase()
    return brands
      .filter((brand) => {
        const matchesSearch = !term || brand.name.toLowerCase().includes(term)
        return matchesSearch
      })
      .sort((a, b) => a.id - b.id)
  }, [brands, searchTerm])

  const totalItems = filteredBrands.length
  const totalPages = Math.ceil(totalItems / PAGE_SIZE)

  const paginatedBrands = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE
    return filteredBrands.slice(start, start + PAGE_SIZE)
  }, [filteredBrands, page])

  const changePage = useCallback((next) => setPage(next), [])

  // Reemplaza el efecto `setPage(1)` que reaccionaba a la búsqueda: el
  // reinicio de página ocurre en el mismo evento que cambia el filtro.
  const setSearch = useCallback((value) => {
    setSearchTerm(value)
    setPage(1)
  }, [])

  const clearFilters = useCallback(() => {
    setSearchTerm('')
    setPage(1)
  }, [])

  async function saveBrand(data) {
    try {
      await createBrand.mutateAsync(data)
      notify.success('Marca creada correctamente')
      setOpenForm(false)
    } catch (error) {
      notify.error(error.response?.data?.detail || 'Error al guardar marca')
    }
  }

  return {
    brands: paginatedBrands,
    hasBrands: brands.length > 0,
    loading: brandsQuery.isPending,
    openForm,
    saving: createBrand.isPending,
    search: searchTerm,
    page,
    pageSize: PAGE_SIZE,
    totalItems,
    totalPages,
    changePage,
    clearFilters,
    saveBrand,
    setOpenForm,
    setSearch,
    startCreate: () => setOpenForm(true),
  }
}
