import { Tags } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { useNotification } from '@/components/shared/notifications/useNotification'
import { Alert, AlertDescription } from '@/components/ui/Alert'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/AlertDialog'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/Field'
import { Input } from '@/components/ui/Input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import { Skeleton } from '@/components/ui/Skeleton'
import { Spinner } from '@/components/ui/Spinner'
import { CapacityStepper } from '../components/CapacityStepper'
import { KegFillPreview } from '../components/KegFillPreview'
import { capacityLabel, fillErrorMessage, lotLabel, quantityOf, remainderWarning, todayIso } from '../dto/kegFill.dto'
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
  const navigate = useNavigate()
  const {
    lots, lot, lines, states, locations, loading, planLoading, planError,
    values, preview, liters, setField, setQuantity, reset, fill,
  } = useKegFill()

  const [confirming, setConfirming] = useState(false)

  const doFill = () =>
    fill.mutate(undefined, {
      onSuccess: (kegs) => {
        notify.success(`Se embarrilaron ${kegs.length} barriles: ${kegs.map((k) => k.code).join(', ')}.`)
        // The labels are printed right after filling.
        navigate(`/barriles/etiquetas?lote=${lot.lot_id}`)
      },
      onError: (err) => notify.error(fillErrorMessage(err)),
    })

  const produced = lot ? `${Number(lot.produced_quantity)} ${lot.uom_symbol}` : null
  // Only comparable when the lot is measured in liters.
  const overLot = lot?.uom_symbol?.trim().toLowerCase() === 'l' && liters > Number(lot.produced_quantity)
  const warning = !overLot && lines.length > 0 ? remainderWarning(lot, lines, liters) : null

  // If the lot is not filled completely, ask to confirm before filling.
  const submit = (event) => {
    event.preventDefault()
    if (warning) setConfirming(true)
    else doFill()
  }

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Embarrilar lote</h1>
        <p className="text-sm text-muted-foreground">
          Elegí el lote y el sistema recomienda qué barriles disponibles llenar. Podés ajustar las cantidades.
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
                      max={todayIso()}
                      value={values.transferDate}
                      onChange={(e) => setField('transferDate', e.target.value)}
                    />
                    <FieldDescription>Cuando la cerveza pasa del fermentador al barril.</FieldDescription>
                  </Field>
                </div>

                <fieldset className="space-y-2">
                  <legend className="mb-2 text-sm font-medium">Barriles por capacidad</legend>
                  {!lot ? (
                    <p className="text-sm text-muted-foreground">Elegí un lote para ver la recomendación.</p>
                  ) : planError ? (
                    <Alert variant="destructive">
                      <AlertDescription>{fillErrorMessage(planError)}</AlertDescription>
                    </Alert>
                  ) : planLoading && lines.length === 0 ? (
                    <Skeleton className="h-24" />
                  ) : (
                    <div className="grid gap-2 sm:grid-cols-2">
                      {lines.map((line) => (
                        <CapacityStepper
                          key={line.capacity_id}
                          label={capacityLabel(line)}
                          value={quantityOf(line, values.quantities)}
                          max={line.available_codes.length}
                          onChange={(n) => setQuantity(line, n)}
                        />
                      ))}
                    </div>
                  )}
                  <p className={`text-sm tabular-nums ${overLot ? 'text-destructive' : 'text-muted-foreground'}`}>
                    {preview.length} barriles · {liters} L{produced && ` de ${produced} del lote`}
                    {overLot && '. Supera lo producido: revisá las cantidades.'}
                  </p>
                </fieldset>

                <div className="grid gap-4 md:grid-cols-2">
                  <CatalogSelect
                    id="kegFillState"
                    label="Estado al llenar"
                    value={values.stateId}
                    onChange={(v) => setField('stateId', v)}
                    entries={states}
                  />
                  <CatalogSelect
                    id="kegFillLocation"
                    label="Ubicación"
                    value={values.locationId}
                    onChange={(v) => setField('locationId', v)}
                    entries={locations}
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" disabled={fill.isPending} onClick={reset}>
                    Limpiar
                  </Button>
                  <Button type="submit" disabled={fill.isPending || !lot || preview.length === 0 || overLot}>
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

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Embarrilar sin completar el lote?</AlertDialogTitle>
            <AlertDialogDescription>
              {warning} Una vez embarrilado, el lote no se puede completar después.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Volver</AlertDialogCancel>
            <AlertDialogAction onClick={doFill}>Embarrilar igual</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
