import { Tags } from 'lucide-react'

import { useNotification } from '@/components/shared/notifications/useNotification'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/Field'
import { Input } from '@/components/ui/Input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import { Skeleton } from '@/components/ui/Skeleton'
import { Spinner } from '@/components/ui/Spinner'
import { CapacityStepper } from '../components/CapacityStepper'
import { KegFillPreview } from '../components/KegFillPreview'
import { fillErrorMessage, lotLabel } from '../dto/kegFill.dto'
import { useKegFill } from '../hooks/useKegFill'

function CatalogSelect({ id, label, value, onChange, entries }) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {entries.map((entry) => (
            <SelectItem key={entry.id} value={String(entry.id)}>
              {entry.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}

export default function KegFillPage() {
  const notify = useNotification()
  const { lots, lot, states, locations, capacities, loading, values, preview, liters, setField, setQuantity, reset, fill } =
    useKegFill()

  const submit = (event) => {
    event.preventDefault()
    fill.mutate(undefined, {
      onSuccess: (kegs) =>
        notify.success(`Se embarrilaron ${kegs.length} barriles: ${kegs[0].code} a ${kegs.at(-1).code}.`),
      onError: (err) => notify.error(fillErrorMessage(err)),
    })
  }

  const produced = lot ? `${Number(lot.produced_quantity)} ${lot.uom_symbol}` : null
  // Only comparable when the lot is measured in liters.
  const overLot = lot?.uom_symbol === 'L' && liters > Number(lot.produced_quantity)

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Embarrilar lote</h1>
        <p className="text-sm text-muted-foreground">
          Cargá cuántos barriles salieron de la cocción. Se genera un identificador por barril.
        </p>
      </header>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Card className="min-w-0">
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                <Skeleton className="h-9" />
                <Skeleton className="h-9" />
                <Skeleton className="h-32" />
              </div>
            ) : (
              <form className="space-y-5" onSubmit={submit}>
                <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_12rem] [&>*]:min-w-0">
                  <Field>
                    <FieldLabel htmlFor="kegFillLot">Lote</FieldLabel>
                    <Select value={values.lotId} onValueChange={(v) => setField('lotId', v)}>
                      <SelectTrigger id="kegFillLot" className="w-full min-w-0">
                        <SelectValue
                          placeholder={lots.length ? 'Elegí un lote completado' : 'No hay lotes para embarrilar'}
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {lots.map((l) => (
                          <SelectItem key={l.lot_id} value={String(l.lot_id)}>
                            {lotLabel(l)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="kegFillDate">Fecha de trasvase</FieldLabel>
                    <Input
                      id="kegFillDate"
                      type="date"
                      required
                      value={values.transferDate}
                      onChange={(e) => setField('transferDate', e.target.value)}
                    />
                    <FieldDescription>Cuando la cerveza pasa del fermentador al barril.</FieldDescription>
                  </Field>
                </div>

                <fieldset className="space-y-2">
                  <legend className="mb-2 text-sm font-medium">Barriles por capacidad</legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {capacities.map((c) => (
                      <CapacityStepper
                        key={c.id}
                        label={c.name}
                        value={values.quantities[c.id] ?? 0}
                        onChange={(n) => setQuantity(c.id, n)}
                      />
                    ))}
                  </div>
                  <p className={`text-sm tabular-nums ${overLot ? 'text-destructive' : 'text-muted-foreground'}`}>
                    {preview.length} barriles · {liters} L{produced && ` de ${produced} del lote`}
                    {overLot && '. Supera lo producido: revisá las cantidades.'}
                  </p>
                </fieldset>

                <div className="grid gap-4 md:grid-cols-2">
                  <CatalogSelect
                    id="kegFillState"
                    label="Estado inicial"
                    value={values.stateId}
                    onChange={(v) => setField('stateId', v)}
                    entries={states}
                  />
                  <CatalogSelect
                    id="kegFillLocation"
                    label="Ubicación inicial"
                    value={values.locationId}
                    onChange={(v) => setField('locationId', v)}
                    entries={locations}
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" disabled={fill.isPending} onClick={reset}>
                    Limpiar
                  </Button>
                  <Button type="submit" disabled={fill.isPending || !lot || preview.length === 0}>
                    {fill.isPending ? <Spinner data-icon="inline-start" /> : <Tags data-icon="inline-start" />}
                    Embarrilar
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>

        <KegFillPreview rows={preview} />
      </div>
    </div>
  )
}
