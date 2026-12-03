import { Spinner } from "@/components/ui/Spinner"
import { AuditLogHistory } from "@/components/shared/AuditLogHistory"

import { CancelProductionModal } from "../components/CancelProductionModal"
import { DiscardProductionModal } from "../components/DiscardProductionModal"
import { ExecuteProductionModal } from "../components/ExecuteProductionModal"
import { ProductionOrderHeader } from "../components/ProductionOrderHeader"
import { ProductionOrderIngredientsSection } from "../components/ProductionOrderIngredientsSection"
import { ProductionOrderMovementsSection } from "../components/ProductionOrderMovementsSection"
import { ProductionOrderPlanningSection } from "../components/ProductionOrderPlanningSection"
import { ProductionOrderSidebar } from "../components/ProductionOrderSidebar"
import { resolveOrderCostLabels } from "../dto/production.dto"
import { useProductionOrderDetailPage } from "../hooks/useProductionOrderDetailPage"

/**
 * Detalle de una orden de producción.
 * Solo compone layout; el estado vive en `useProductionOrderDetailPage`.
 */
export default function ProductionOrderDetailPage() {
  const {
    order,
    loading,
    error,
    isPlanned,
    isDone,
    executeOpen,
    cancelOpen,
    discardOpen,
    qtyValue,
    dateValue,
    savingEdit,
    missingIngredients,
    auditRefreshKey,
    hasChanges,
    openExecute,
    closeExecute,
    openCancel,
    closeCancel,
    openDiscard,
    closeDiscard,
    handleQuantityChange,
    handleDateChange,
    dismissMissingIngredients,
    handleExecute,
    handleCancel,
    handleDiscard,
    handleSave,
  } = useProductionOrderDetailPage()

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Spinner />
      </div>
    )
  }

  if (error) {
    return <p>Ocurrió un error al cargar.</p>
  }

  const { unitCost, totalCost } = resolveOrderCostLabels(order)

  return (
    <div className="grid grid-cols-1 grid-rows-[auto_minmax(0,1fr)] lg:grid-cols-[300px_1fr] gap-6 h-full">
      <ProductionOrderHeader
        order={order}
        isPlanned={isPlanned}
        isDone={isDone}
        onExecute={openExecute}
        onCancel={openCancel}
        onDiscard={openDiscard}
      />

      <ProductionOrderSidebar
        order={order}
        isPlanned={isPlanned}
        unitCostLabel={unitCost}
        totalCostLabel={totalCost}
      />

      <main className="min-h-0 overflow-y-auto">
        {isPlanned ? (
          <div className="space-y-6">
            <ProductionOrderIngredientsSection order={order} />
            <ProductionOrderPlanningSection
              order={order}
              qtyValue={qtyValue}
              dateValue={dateValue}
              missingIngredients={missingIngredients}
              hasChanges={hasChanges}
              savingEdit={savingEdit}
              onQuantityChange={handleQuantityChange}
              onDateChange={handleDateChange}
              onDismissMissing={dismissMissingIngredients}
              onSave={handleSave}
            />
          </div>
        ) : (
          <ProductionOrderMovementsSection order={order} />
        )}
      </main>

      <section className="bg-card text-card-foreground rounded-lg border shadow-sm p-4 space-y-4 lg:col-span-2">
        <h2 className="text-lg font-semibold">Registro de actividad</h2>
        <AuditLogHistory
          entityType="production_order"
          entityId={order?.id}
          refreshKey={auditRefreshKey}
        />
      </section>

      <ExecuteProductionModal
        open={executeOpen}
        order={order}
        onExecute={handleExecute}
        onClose={closeExecute}
      />

      <CancelProductionModal
        open={cancelOpen}
        order={order}
        onCancel={handleCancel}
        onClose={closeCancel}
      />

      <DiscardProductionModal
        open={discardOpen}
        order={order}
        onDiscard={handleDiscard}
        onClose={closeDiscard}
      />
    </div>
  )
}
