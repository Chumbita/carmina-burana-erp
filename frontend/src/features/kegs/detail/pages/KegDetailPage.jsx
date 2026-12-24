import { ArrowLeft, Printer } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'

import { useNotification } from '@/components/shared/notifications/useNotification'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/Skeleton'
import { formatDate } from '@/lib/utils/formatters'
import { KegFillHistory, KegMovementHistory } from '../components/KegHistory'
import { MoveKegCard } from '../components/MoveKegCard'
import { moveErrorMessage } from '../dto/kegDetail.dto'
import { useKegDetail } from '../hooks/useKegDetail'

function Row({ label, value }) {
  return (
    <div className="flex justify-between gap-4 text-sm">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right font-medium wrap-anywhere">{value}</dd>
    </div>
  )
}

function CurrentLot({ code, current }) {
  return (
    <Card className="min-w-0 gap-4">
      <CardHeader>
        <CardTitle>{current ? current.beer_name : 'Sin cerveza'}</CardTitle>
      </CardHeader>
      <CardContent>
        {current ? (
          <div className="space-y-4">
            <dl className="space-y-2">
              <Row label="Lote" value={current.lot_code} />
              <Row label="Estilo" value={current.style ?? '—'} />
              <Row label="Elaboración" value={formatDate(current.production_date)} />
              <Row label="Trasvase" value={formatDate(current.transfer_date)} />
              <Row label="Vencimiento" value={formatDate(current.expiration_date)} />
            </dl>
            <Button asChild variant="outline" className="h-11 w-full">
              <Link to={`/barriles/etiquetas?barril=${encodeURIComponent(code)}`}>
                <Printer />
                Imprimir etiqueta
              </Link>
            </Button>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">El barril no tiene ningún lote ahora.</p>
        )}
      </CardContent>
    </Card>
  )
}

function KegDetail({ code }) {
  const notify = useNotification()
  const detail = useKegDetail(code)
  const { keg } = detail

  const move = (data) =>
    detail.move.mutate(data, {
      onSuccess: (moved) =>
        notify.success(data.emptied ? `${moved.code} quedó vacío.` : `Se guardó el cambio de ${moved.code}.`),
      onError: (err) => notify.error(moveErrorMessage(err)),
    })

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="flex items-center gap-3">
        <Button asChild variant="outline" size="icon" className="size-11">
          <Link to="/barriles" aria-label="Volver al parque de barriles">
            <ArrowLeft />
          </Link>
        </Button>
        <div className="min-w-0 space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight wrap-anywhere">{keg?.code ?? code}</h1>
          {keg && (
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <Badge>{keg.state_name}</Badge>
              <span>{keg.location_name}</span>
              <span>· {keg.capacity_name}</span>
            </div>
          )}
        </div>
      </header>

      {detail.loading && (
        <div className="space-y-4">
          <Skeleton className="h-48" />
          <Skeleton className="h-56" />
        </div>
      )}

      {!detail.loading && detail.error && (
        <p className="text-sm text-destructive">
          {detail.notFound ? `No existe ningún barril con el código ${code}.` : 'No se pudo cargar el barril.'}
        </p>
      )}

      {!detail.loading && !detail.error && (
        <div className="grid gap-4 md:grid-cols-2">
          <CurrentLot code={keg.code} current={keg.current} />
          <MoveKegCard detail={detail} onMove={move} />
          <KegMovementHistory movements={keg.movements} />
          <KegFillHistory fills={keg.fills} />
        </div>
      )}
    </div>
  )
}

export default function KegDetailPage() {
  const { code } = useParams()
  // The key drops a half-made selection when another keg is opened.
  return <KegDetail key={code} code={code} />
}
