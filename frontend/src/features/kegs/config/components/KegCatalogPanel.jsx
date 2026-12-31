import { useState } from 'react'
import { Check, CircleCheck, CircleOff, MoreHorizontal, Pencil, Plus, Trash2, X } from 'lucide-react'

import { useNotification } from '@/components/shared/notifications/useNotification'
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
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu'
import { Input } from '@/components/ui/Input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import { Skeleton } from '@/components/ui/Skeleton'
import {
  LOCATION_KINDS,
  catalogErrorMessage,
  locationKindLabel,
  toCatalogPayload,
} from '../dto/kegCatalog.dto'
import { useKegCatalog } from '../hooks/useKegCatalog'

const entryValue = (catalog, entry) => (catalog.numeric ? String(Number(entry.liters)) : entry.name)

function KindSelect({ value, onChange, id }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger id={id} size="sm" className="w-28" aria-label="Tipo de ubicación">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {LOCATION_KINDS.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** Fila editable en línea: mismo formulario para alta y edición. */
function EntryForm({ catalog, initial, saving, onSubmit, onCancel, submitLabel }) {
  const [value, setValue] = useState(initial.value)
  const [kind, setKind] = useState(initial.kind)

  const submit = (event) => {
    event.preventDefault()
    if (!value.trim()) return
    onSubmit({ value: value.trim(), kind })
  }

  return (
    <form className="flex flex-wrap items-center gap-2" onSubmit={submit}>
      <Input
        autoFocus={Boolean(onCancel)}
        type={catalog.numeric ? 'number' : 'text'}
        min={catalog.numeric ? '0.01' : undefined}
        step={catalog.numeric ? '0.01' : undefined}
        inputMode={catalog.numeric ? 'decimal' : undefined}
        maxLength={catalog.numeric ? undefined : 60}
        aria-label={catalog.placeholder}
        placeholder={catalog.placeholder}
        className="h-8 min-w-40 flex-1"
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      {catalog.hasKind && <KindSelect value={kind} onChange={setKind} />}
      <Button type="submit" size="sm" disabled={saving || !value.trim()} aria-label={submitLabel}>
        {onCancel ? <Check /> : <Plus />}
        <span className={onCancel ? 'sr-only' : undefined}>{submitLabel}</span>
      </Button>
      {onCancel && (
        <Button type="button" variant="ghost" size="icon-sm" onClick={onCancel} aria-label="Cancelar">
          <X />
        </Button>
      )}
    </form>
  )
}

export function KegCatalogPanel({ catalog }) {
  const notify = useNotification()
  const { entries, loading, error, create, update, remove } = useKegCatalog(catalog.key)
  const [editingId, setEditingId] = useState(null)
  const [pendingDelete, setPendingDelete] = useState(null)
  const [formKey, setFormKey] = useState(0)

  const onError = (err) => notify.error(catalogErrorMessage(err))

  const handleCreate = (fields) =>
    create.mutate(toCatalogPayload(catalog, fields), {
      onSuccess: () => setFormKey((key) => key + 1),
      onError,
    })

  const handleUpdate = (id, fields) =>
    update.mutate(
      { id, data: toCatalogPayload(catalog, fields) },
      { onSuccess: () => setEditingId(null), onError }
    )

  // Sends the name too: the update request requires it.
  const toggleFlag = (entry, flag) =>
    update.mutate({ id: entry.id, data: { name: entry.name, [flag]: !entry[flag] } }, { onError })

  const handleDelete = () =>
    remove.mutate(pendingDelete.id, {
      onSuccess: () => setPendingDelete(null),
      onError,
    })

  return (
    <Card className="gap-4">
      <CardHeader>
        <CardTitle>{catalog.title}</CardTitle>
        <CardDescription>{catalog.description}</CardDescription>
      </CardHeader>

      <CardContent className="space-y-3">
        {loading && (
          <div className="space-y-2">
            <Skeleton className="h-8" />
            <Skeleton className="h-8" />
            <Skeleton className="h-8" />
          </div>
        )}

        {error && <p className="text-sm text-destructive">No se pudo cargar el listado.</p>}

        {!loading && !error && entries.length === 0 && (
          <p className="text-sm text-muted-foreground">Todavía no hay registros.</p>
        )}

        {entries.length > 0 && (
          <ul className="divide-y rounded-md border">
            {entries.map((entry) => (
              <li key={entry.id} className="flex min-h-11 items-center gap-2 px-3 py-1.5">
                {editingId === entry.id ? (
                  <div className="flex-1">
                    <EntryForm
                      catalog={catalog}
                      initial={{ value: entryValue(catalog, entry), kind: entry.kind }}
                      saving={update.isPending}
                      submitLabel="Guardar"
                      onSubmit={(fields) => handleUpdate(entry.id, fields)}
                      onCancel={() => setEditingId(null)}
                    />
                  </div>
                ) : (
                  <>
                    <span className="flex-1 text-sm font-medium">{entry.name}</span>
                    {entry.is_fillable && <Badge variant="secondary">Apto para llenar</Badge>}
                    {entry.closes_fill && <Badge variant="secondary">Vacía el barril</Badge>}
                    {catalog.hasKind && (
                      <Badge variant="outline">{locationKindLabel(entry.kind)}</Badge>
                    )}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-sm" aria-label={`Acciones de ${entry.name}`}>
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => setEditingId(entry.id)}>
                          <Pencil />
                          Editar
                        </DropdownMenuItem>
                        {catalog.key === 'states' && (
                          <>
                            <DropdownMenuItem onSelect={() => toggleFlag(entry, 'is_fillable')}>
                              {entry.is_fillable ? <CircleOff /> : <CircleCheck />}
                              {entry.is_fillable ? 'Quitar apto para llenar' : 'Marcar apto para llenar'}
                            </DropdownMenuItem>
                            <DropdownMenuItem onSelect={() => toggleFlag(entry, 'closes_fill')}>
                              {entry.closes_fill ? <CircleOff /> : <CircleCheck />}
                              {entry.closes_fill ? 'Quitar que vacía el barril' : 'Marcar que vacía el barril'}
                            </DropdownMenuItem>
                          </>
                        )}
                        <DropdownMenuItem variant="destructive" onSelect={() => setPendingDelete(entry)}>
                          <Trash2 />
                          Desactivar
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}

        <EntryForm
          key={formKey}
          catalog={catalog}
          initial={{ value: '', kind: 'own' }}
          saving={create.isPending}
          submitLabel="Agregar"
          onSubmit={handleCreate}
        />
      </CardContent>

      <AlertDialog open={Boolean(pendingDelete)} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Desactivar “{pendingDelete?.name}”</AlertDialogTitle>
            <AlertDialogDescription>
              Dejará de aparecer en las opciones nuevas. Los barriles que ya lo usan no cambian, y
              si lo volvés a crear con el mismo nombre se reactiva.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={remove.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction disabled={remove.isPending} onClick={handleDelete}>
              {remove.isPending ? 'Desactivando…' : 'Desactivar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}
