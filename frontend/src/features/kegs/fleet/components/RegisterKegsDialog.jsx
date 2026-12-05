import { useState } from 'react'

import { Button } from '@/components/ui/Button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/Field'
import { Input } from '@/components/ui/Input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import { Spinner } from '@/components/ui/Spinner'

const MAX_KEGS = 500

function CatalogSelect({ id, label, value, onChange, entries }) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue placeholder="Elegí una opción" />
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

const firstId = (entries) => (entries[0] ? String(entries[0].id) : '')

/** Registers new physical kegs; the system assigns their fixed codes. */
export function RegisterKegsDialog({ open, onOpenChange, capacities, states, locations, saving, onSubmit }) {
  const [values, setValues] = useState({ quantity: '1', capacity: '', state: '', location: '' })
  const set = (key) => (value) => setValues((current) => ({ ...current, [key]: value }))

  // Catalog defaults: the first active entry, until the user picks another.
  const capacity = values.capacity || firstId(capacities)
  // A new keg usually arrives ready to fill, so prefer a fillable state.
  const state = values.state || firstId(states.filter((s) => s.is_fillable)) || firstId(states)
  const location = values.location || firstId(locations)
  const quantity = Number(values.quantity)
  const valid = Number.isInteger(quantity) && quantity >= 1 && quantity <= MAX_KEGS && capacity && state && location

  const submit = (event) => {
    event.preventDefault()
    onSubmit({
      quantity,
      capacity_id: Number(capacity),
      state_id: Number(state),
      location_id: Number(location),
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form className="grid gap-5" onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>Agregar barriles</DialogTitle>
            <DialogDescription>
              Cada barril recibe un identificador fijo (B-001, B-002…) que no cambia entre lotes.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-2 [&>*]:min-w-0">
            <Field>
              <FieldLabel htmlFor="kegQuantity">Cantidad</FieldLabel>
              <Input
                id="kegQuantity"
                type="number"
                inputMode="numeric"
                min={1}
                max={MAX_KEGS}
                required
                value={values.quantity}
                onChange={(e) => set('quantity')(e.target.value)}
              />
              <FieldDescription>Hasta {MAX_KEGS} por vez.</FieldDescription>
            </Field>
            <CatalogSelect id="kegCapacity" label="Capacidad" value={capacity} onChange={set('capacity')} entries={capacities} />
            <CatalogSelect id="kegState" label="Estado inicial" value={state} onChange={set('state')} entries={states} />
            <CatalogSelect id="kegLocation" label="Ubicación" value={location} onChange={set('location')} entries={locations} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={!valid || saving}>
              {saving && <Spinner />}
              Agregar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
