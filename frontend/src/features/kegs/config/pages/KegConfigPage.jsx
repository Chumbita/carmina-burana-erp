import { KegCatalogPanel } from '../components/KegCatalogPanel'
import { KEG_CATALOGS } from '../dto/kegCatalog.dto'

export default function KegConfigPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Configuración de barriles</h1>
        <p className="text-sm text-muted-foreground">
          Definí los estados, ubicaciones y capacidades que usa el equipo al mover barriles.
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-3">
        {KEG_CATALOGS.map((catalog) => (
          <KegCatalogPanel key={catalog.key} catalog={catalog} />
        ))}
      </div>
    </div>
  )
}
