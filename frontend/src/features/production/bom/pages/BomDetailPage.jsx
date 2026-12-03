import { EntityDetailPage } from "@/components/shared/detail-page/EntityDetailPage"

import { BomAuditLogHistory } from "../components/BomAuditLogHistory"
import { BomDetailContent } from "../components/BomDetailContent"
import { BomDetailSidebar } from "../components/BomDetailSidebar"
import { useBomDetailPage } from "../hooks/useBomDetailPage"

/**
 * Detalle de una fórmula (BOM). Solo compone layout y conecta el hook de página.
 */
export default function BomDetailPage() {
  const {
    bom,
    loading,
    error,
    editMode,
    isSaving,
    auditRefreshKey,
    control,
    fields,
    isDirty,
    isValid,
    editError,
    items,
    isLineNew,
    selectedComponentIds,
    handleAddLine,
    handleRemoveLine,
    handleSubmit,
    handleSaveSubmit,
    handleCancel,
    startEditing,
    setValue,
  } = useBomDetailPage()

  const content = (
    <BomDetailContent
      bom={bom}
      editMode={editMode}
      editError={editError}
      control={control}
      fields={fields}
      items={items}
      selectedComponentIds={selectedComponentIds}
      isLineNew={isLineNew}
      isSaving={isSaving}
      isDirty={isDirty}
      isValid={isValid}
      handleAddLine={handleAddLine}
      handleRemoveLine={handleRemoveLine}
      startEditing={startEditing}
      handleCancel={handleCancel}
      setValue={setValue}
    />
  )

  return (
    <EntityDetailPage loading={loading} error={error}>
      <EntityDetailPage.Header name={bom?.parent_item_name} />

      <BomDetailSidebar bom={bom} />

      <EntityDetailPage.Content>
        {editMode ? (
          <form
            id="bom-edit-form"
            onSubmit={handleSubmit(handleSaveSubmit)}
            className="flex flex-col h-full"
          >
            {content}
          </form>
        ) : (
          content
        )}
      </EntityDetailPage.Content>

      {bom?.parent_item_id && (
        <section className="lg:col-span-2 p-4">
          <h2 className="text-sm font-semibold mb-3">Historial</h2>
          <BomAuditLogHistory parentItemId={bom.parent_item_id} refreshKey={auditRefreshKey} />
        </section>
      )}
    </EntityDetailPage>
  )
}
