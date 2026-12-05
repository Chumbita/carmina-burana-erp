import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'

export function KegFillPreview({ rows }) {
  return (
    <Card className="gap-4">
      <CardHeader>
        <CardTitle>Barriles a llenar</CardTitle>
        <CardDescription>Buscalos por el código de la hoja que tienen pegada.</CardDescription>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Elegí un lote: el sistema recomienda qué barriles llenar.
          </p>
        ) : (
          <ul className="max-h-[28rem] divide-y overflow-y-auto rounded-md border">
            {rows.map((row) => (
              <li key={row.code} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                <span className="min-w-0 break-all font-medium tabular-nums">{row.code}</span>
                <span className="shrink-0 whitespace-nowrap text-muted-foreground">{row.capacity}</span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
