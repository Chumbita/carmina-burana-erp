import { Badge } from '@/components/ui/Badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { formatDate } from '@/lib/utils/formatters'
import { changeLabel, formatUtc } from '../dto/kegDetail.dto'

function HistoryCard({ title, emptyMessage, items, renderItem }) {
  return (
    <Card className="min-w-0 gap-4">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">{emptyMessage}</p>
        ) : (
          <ul className="divide-y">
            {items.map((item) => (
              <li key={item.id} className="space-y-1 py-3 text-sm wrap-anywhere first:pt-0 last:pb-0">
                {renderItem(item)}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}

export function KegMovementHistory({ movements }) {
  return (
    <HistoryCard
      title="Movimientos"
      emptyMessage="Todavía no hay movimientos registrados."
      items={movements}
      renderItem={(movement) => {
        const state = changeLabel(movement.from_state, movement.to_state)
        const location = changeLabel(movement.from_location, movement.to_location)
        return (
          <>
            {state && <p className="font-medium">{state}</p>}
            {location && <p className={state ? undefined : 'font-medium'}>{location}</p>}
            {movement.emptied && <Badge variant="outline">Se vació</Badge>}
            <p className="text-muted-foreground">
              {formatUtc(movement.created_at)} · {movement.user_name}
            </p>
          </>
        )
      }}
    />
  )
}

export function KegFillHistory({ fills }) {
  return (
    <HistoryCard
      title="Lotes que tuvo"
      emptyMessage="Este barril todavía no se llenó."
      items={fills}
      renderItem={(fill) => (
        <>
          <p className="font-medium">
            {fill.lot_code} · {fill.beer_name}
          </p>
          <p className="text-muted-foreground">
            Trasvase {formatDate(fill.transfer_date)} ·{' '}
            {fill.emptied_at ? `Vaciado ${formatUtc(fill.emptied_at)}` : 'Contenido actual'}
          </p>
        </>
      )}
    />
  )
}
