import { BoxesIcon } from "lucide-react"

import { EntityDetailPage } from "@/components/shared/detail-page/EntityDetailPage"
import { formatDecimal } from "@/lib/utils/formatters"

import { formatBomDate, getBomStatusLabel } from "../dto/bom.dto"

/**
 * Sidebar de metadatos de la fórmula.
 */
export function BomDetailSidebar({ bom }) {
  return (
    <EntityDetailPage.Sidebar icon={<BoxesIcon className="h-10 w-10 text-gray-400" />}>
      <EntityDetailPage.Sidebar.Row label="Versión" value={bom?.version} />
      <EntityDetailPage.Sidebar.Row
        label="Cantidad"
        value={`${formatDecimal(bom?.quantity)} ${bom?.bom_uom_symbol ?? ""}`}
      />
      <EntityDetailPage.Sidebar.Row label="Vigente desde" value={formatBomDate(bom?.valid_from)} />
      {bom?.is_active !== true && (
        <EntityDetailPage.Sidebar.Row
          label="Vigente hasta"
          value={formatBomDate(bom?.valid_to)}
        />
      )}
      <EntityDetailPage.Sidebar.Row label="Estado" value={getBomStatusLabel(bom?.is_active)} />
      <EntityDetailPage.Sidebar.Row label="Insumos" value={bom?.components_count} />
    </EntityDetailPage.Sidebar>
  )
}

export default BomDetailSidebar
