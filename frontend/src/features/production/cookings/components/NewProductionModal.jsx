import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog"
import { useManufacturableItems } from "@/hooks/useItems"

import { useNewProductionModal } from "../hooks/useNewProductionModal"
import { ProductionForm } from "./ProductionForm"
import { StockInsufficientBanner } from "./StockInsufficientBanner"

export function NewProductionModal({ open, onClose, onSubmit }) {
  const {
    manufacturableItems,
    loading: optionsLoading,
  } = useManufacturableItems()

  const {
    isSubmitting,
    selectedBom,
    bomLoading,
    missingIngredients,
    submitBlocked,
    handleItemChange,
    handleQuantityChange,
    handleDismissMissing,
    handleSubmit,
    handleClose,
  } = useNewProductionModal({ onSubmit, onClose })

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="!w-[60vw] !max-w-[700px] sm:!max-w-[95vw] max-h-[80vh] p-0 overflow-hidden flex flex-col">
        <DialogHeader className="p-6 pb-2">
          <DialogTitle className="text-xl font-bold">Registrar producción</DialogTitle>
        </DialogHeader>
        <div className="flex-1 overflow-y-auto p-6 pt-2">
          <ProductionForm
            defaultValues={{
              item_id: undefined,
              bom_id: undefined,
              planned_quantity: 1,
              schedule_date: "",
              description: "",
            }}
            onSubmit={handleSubmit}
            onCancel={handleClose}
            submitLabel="Planificar"
            cancelLabel="Cancelar"
            isSubmitting={isSubmitting}
            manufacturableItems={manufacturableItems}
            optionsLoading={optionsLoading}
            onItemChange={handleItemChange}
            selectedBom={selectedBom}
            bomLoading={bomLoading}
            submitBlocked={submitBlocked}
            beforeFooter={
              missingIngredients && (
                <StockInsufficientBanner
                  message={missingIngredients.message}
                  missing={missingIngredients.missing}
                  onDismiss={handleDismissMissing}
                />
              )
            }
            onQuantityChange={handleQuantityChange}
          />
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default NewProductionModal
