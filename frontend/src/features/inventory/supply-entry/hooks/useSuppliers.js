import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'

import { supplierService } from '@/lib/api/supplierService'
import { queryKeys } from '@/lib/query-keys'

export function useSuppliers() {
  const [suppliers, setSuppliers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const queryClient = useQueryClient()

  async function getSuppliers() {
    try {
      setLoading(true)
      setError(null)
      const data = await supplierService.getOptions()
      setSuppliers(data)
      return data
    } catch (err) {
      setError(err)
      throw err
    } finally {
      setLoading(false)
    }
  }

  async function createSupplier(data) {
    try {
      const supplier = await supplierService.create(data)
      // Mantener coherente el cache del catálogo de proveedores que gestiona
      // TanStack Query en la feature `suppliers`.
      queryClient.invalidateQueries({ queryKey: queryKeys.suppliers.all })
      await getSuppliers()
      return supplier
    } catch (err) {
      setError(err)
      throw err
    }
  }

  useEffect(() => {
    getSuppliers().catch(() => {})
  }, [])

  return {
    suppliers,
    loading,
    error,
    getSuppliers,
    createSupplier,
  }
}
