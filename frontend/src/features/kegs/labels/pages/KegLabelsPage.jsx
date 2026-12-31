import { Printer } from 'lucide-react'
import { createPortal } from 'react-dom'

import { Alert, AlertDescription } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Label } from '@/components/ui/Label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import { Skeleton } from '@/components/ui/Skeleton'
import { KegLabelSheet } from '../components/KegLabelSheet'
import { isLocalAddress } from '../dto/kegLabel.dto'
import { useKegLabels } from '../hooks/useKegLabels'

function emptyMessage(kegCode, hasLots) {
  if (kegCode) return `El barril ${kegCode} no tiene ningún lote ahora.`
  if (hasLots) return 'Ese lote ya no está en ningún barril.'
  return 'Todavía no hay barriles llenos. Embarrilá un lote para imprimir sus etiquetas.'
}

export default function KegLabelsPage() {
  const { labels, lots, lotId, kegCode, loading, error, setLotId } = useKegLabels()

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Etiquetas de barriles</h1>
          <p className="text-sm text-muted-foreground">
            Una por barril, en hoja A4. El QR abre la ficha del barril.
          </p>
        </div>
        <Button onClick={() => window.print()} disabled={labels.length === 0}>
          <Printer />
          Imprimir {labels.length > 0 && `(${labels.length})`}
        </Button>
      </header>

      {loading && <Skeleton className="h-64" />}
      {error && <p className="text-sm text-destructive">No se pudieron cargar las etiquetas.</p>}

      {!loading && !error && (
        <>
          {lots.length > 0 && (
            <div className="max-w-xl space-y-2">
              <Label htmlFor="labels-lot">Lote</Label>
              <Select value={lotId} onValueChange={setLotId}>
                <SelectTrigger id="labels-lot" className="w-full min-w-0">
                  <SelectValue placeholder={kegCode ? `Solo ${kegCode}. Elegí un lote para ver todos` : 'Elegí un lote'} />
                </SelectTrigger>
                <SelectContent>
                  {lots.map((lot) => (
                    <SelectItem key={lot.value} value={lot.value}>
                      {lot.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {isLocalAddress() && labels.length > 0 && (
            <Alert variant="destructive">
              <AlertDescription>
                Abriste el sistema desde {window.location.host}: un celular no va a poder abrir estos QR. Para
                imprimir las definitivas, entrá con la dirección que usa la cervecería.
              </AlertDescription>
            </Alert>
          )}

          {labels.length === 0 ? (
            <p className="text-sm text-muted-foreground">{emptyMessage(kegCode, lots.length > 0)}</p>
          ) : (
            <div className="overflow-x-auto rounded-md border bg-white p-4">
              <KegLabelSheet labels={labels} />
            </div>
          )}
        </>
      )}

      {/* Outside the app layout, so only the sheet reaches the paper (see .print-sheet in globals.css). */}
      {labels.length > 0 &&
        createPortal(
          <div className="print-sheet" aria-hidden="true">
            <KegLabelSheet labels={labels} />
          </div>,
          document.body
        )}
    </div>
  )
}
