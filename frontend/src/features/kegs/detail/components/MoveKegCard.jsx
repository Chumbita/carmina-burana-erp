import { useState } from 'react'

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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Label } from '@/components/ui/Label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'

function EntrySelect({ id, label, entries, value, onChange }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className="w-full data-[size=default]:h-11">
          <SelectValue placeholder="Elegir…" />
        </SelectTrigger>
        <SelectContent>
          {entries.map((entry) => (
            <SelectItem key={entry.id} value={String(entry.id)} className="min-h-10">
              {entry.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

export function MoveKegCard({ detail, onMove }) {
  const { keg, states, locations, stateId, locationId, emptyState, move } = detail
  const [confirming, setConfirming] = useState(false)
  const closesFill = keg.current && states.some((s) => String(s.id) === stateId && s.closes_fill)

  const save = (event) => {
    event.preventDefault()
    onMove({ state_id: Number(stateId), location_id: Number(locationId) })
  }
  const empty = () => onMove({ state_id: emptyState.id, location_id: Number(locationId), emptied: true })

  return (
    <Card className="min-w-0 gap-4">
      <CardHeader>
        <CardTitle>Mover barril</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={save}>
          <EntrySelect id="keg-state" label="Estado" entries={states} value={stateId} onChange={detail.setStateId} />
          <EntrySelect
            id="keg-location"
            label="Ubicación"
            entries={locations}
            value={locationId}
            onChange={detail.setLocationId}
          />
          {closesFill && (
            <p className="text-sm text-muted-foreground">
              Con este estado el barril deja de tener el lote {keg.current.lot_code}.
            </p>
          )}
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button type="submit" className="h-11 sm:flex-1" disabled={!detail.canMove || move.isPending}>
              {move.isPending ? 'Guardando…' : 'Guardar cambio'}
            </Button>
            {keg.current && (
              <Button
                type="button"
                variant="outline"
                className="h-11 sm:flex-1"
                disabled={!emptyState || !locationId || move.isPending}
                onClick={() => setConfirming(true)}
              >
                Marcar vacío
              </Button>
            )}
          </div>
        </form>
      </CardContent>

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Marcar vacío el {keg.code}?</AlertDialogTitle>
            <AlertDialogDescription>
              Deja de tener el lote {keg.current?.lot_code} y pasa a “{emptyState?.name}”. El lote queda en el
              historial del barril.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Volver</AlertDialogCancel>
            <AlertDialogAction onClick={empty}>Marcar vacío</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}
