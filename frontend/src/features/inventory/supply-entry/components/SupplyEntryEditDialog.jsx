import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog'
import { useSupplies } from '@/features/inventory/supplies'

import { useSupplyEntryForm } from '../hooks/useSupplyEntryForm'
import { useSuppliers as useSupplyEntrySuppliers } from '../hooks/useSuppliers'
import { SupplyEntryForm } from './SupplyEntryForm'

function SupplyEntryEditForm({
  entryId,
  initialData,
  availableSupplies,
  supplierOptions,
  suppliersLoading,
  onCreateSupplier,
  onSubmit,
  isSubmitting,
  onCancel,
}) {
  const formHook = useSupplyEntryForm(availableSupplies, onSubmit, {
    initialData,
    mode: 'edit',
  })

  return (
    <SupplyEntryForm
      key={entryId}
      formHook={formHook}
      availableSupplies={availableSupplies}
      supplierOptions={supplierOptions}
      suppliersLoading={suppliersLoading}
      onCreateSupplier={onCreateSupplier}
      layout="modal"
      mode="edit"
      onCancel={onCancel}
      isSubmitting={isSubmitting}
    />
  )
}

/**
 * Contenedor de edición: carga los catálogos en paralelo y monta un formulario
 * nuevo por apertura/recurso para inicializarlo sin efectos de sincronización.
 */
export function SupplyEntryEditDialog({
  open,
  onOpenChange,
  entryId,
  initialData,
  onSubmit,
  isSubmitting,
}) {
  const { supplies } = useSupplies()
  const {
    suppliers: supplierOptions,
    loading: suppliersLoading,
    createSupplier,
  } = useSupplyEntrySuppliers()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-2rem)] max-w-5xl sm:max-w-[75vw] max-h-[90vh] overflow-y-auto p-4 sm:p-8">
        <DialogHeader>
          <DialogTitle className="text-2xl">Editar Abastecimiento</DialogTitle>
        </DialogHeader>
        {open && initialData && (
          <SupplyEntryEditForm
            key={entryId}
            entryId={entryId}
            initialData={initialData}
            availableSupplies={supplies}
            supplierOptions={supplierOptions}
            suppliersLoading={suppliersLoading}
            onCreateSupplier={createSupplier}
            onSubmit={onSubmit}
            isSubmitting={isSubmitting}
            onCancel={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
