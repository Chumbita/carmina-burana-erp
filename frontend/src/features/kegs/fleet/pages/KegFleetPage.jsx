import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { DataTable } from '@/components/shared/DataTable'
import { FilterBar } from '@/components/shared/FilterBar'
import { TablePagination } from '@/components/shared/TablePagination'
import { useNotification } from '@/components/shared/notifications/useNotification'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { Checkbox } from '@/components/ui/Checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select'
import { Skeleton } from '@/components/ui/Skeleton'
import { RegisterKegsDialog } from '../components/RegisterKegsDialog'
import { ALL, AVAILABLE, fleetErrorMessage, nameLookup, toOptions } from '../dto/kegFleet.dto'
import { useKegFleet } from '../hooks/useKegFleet'

const AVAILABILITY_OPTIONS = [
  { value: ALL, label: 'Todos los barriles' },
  { value: AVAILABLE, label: 'Disponibles para llenar' },
]

export default function KegFleetPage() {
  const notify = useNotification()
  const fleet = useKegFleet()
  const [registering, setRegistering] = useState(false)
  const [targetState, setTargetState] = useState('')

  const stateName = nameLookup(fleet.states)
  const capacityName = nameLookup(fleet.capacities)
  const locationName = nameLookup(fleet.locations)
  const fillable = new Set(fleet.states.filter((s) => s.is_fillable).map((s) => s.id))
  const allSelected = fleet.kegs.length > 0 && fleet.selected.size === fleet.kegs.length

  const register = (data) =>
    fleet.register.mutate(data, {
      onSuccess: (kegs) => {
        setRegistering(false)
        notify.success(
          kegs.length === 1 ? `Se agregó el barril ${kegs[0].code}.` : `Se agregaron ${kegs.length} barriles: ${kegs[0].code} a ${kegs.at(-1).code}.`
        )
      },
      onError: (err) => notify.error(fleetErrorMessage(err)),
    })

  const changeState = () =>
    fleet.changeState.mutate(
      { keg_ids: [...fleet.selected], state_id: Number(targetState) },
      {
        onSuccess: (kegs) => notify.success(`${kegs.length} barriles pasaron a ${stateName(Number(targetState))}.`),
        onError: (err) => notify.error(fleetErrorMessage(err)),
      }
    )

  const columns = [
    {
      accessor: 'select',
      header: <Checkbox aria-label="Seleccionar todos" checked={allSelected} onCheckedChange={fleet.toggleAll} />,
      render: (_, keg) => (
        <Checkbox
          aria-label={`Seleccionar ${keg.code}`}
          checked={fleet.selected.has(keg.id)}
          onCheckedChange={() => fleet.toggle(keg.id)}
        />
      ),
    },
    {
      accessor: 'code',
      header: 'Barril',
      render: (code) => (
        <Link to={`/barriles/${code}`} className="font-medium tabular-nums underline-offset-4 hover:underline">
          {code}
        </Link>
      ),
    },
    { accessor: 'capacity_id', header: 'Capacidad', render: (id) => capacityName(id) },
    {
      accessor: 'state_id',
      header: 'Estado',
      render: (id) => <Badge variant={fillable.has(id) ? 'default' : 'secondary'}>{stateName(id)}</Badge>,
    },
    { accessor: 'location_id', header: 'Ubicación', render: (id) => locationName(id) },
  ]

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Parque de barriles</h1>
          <p className="text-sm text-muted-foreground">
            Todos los barriles de la cervecería, con su identificador fijo, estado y ubicación.
          </p>
        </div>
        <Button onClick={() => setRegistering(true)} disabled={fleet.loading}>
          <Plus />
          Agregar barriles
        </Button>
      </header>

      <Card className="min-w-0">
        <CardContent className="space-y-4">
          <FilterBar
            filters={[
              {
                key: 'availability',
                value: fleet.filters.availability,
                options: AVAILABILITY_OPTIONS,
                onChange: (v) => fleet.setFilter('availability', v),
              },
              {
                key: 'capacity',
                value: fleet.filters.capacity,
                options: toOptions(fleet.capacities, 'Todas las capacidades'),
                onChange: (v) => fleet.setFilter('capacity', v),
              },
              {
                key: 'state',
                value: fleet.filters.state,
                options: toOptions(fleet.states, 'Todos los estados'),
                onChange: (v) => fleet.setFilter('state', v),
              },
            ]}
            hasActiveFilters={fleet.hasActiveFilters}
            onClearFilters={fleet.clearFilters}
          />

          {fleet.selected.size > 0 && (
            <div className="flex flex-col gap-2 rounded-md bg-muted p-3 sm:flex-row sm:items-center">
              <span className="text-sm font-medium">{fleet.selected.size} seleccionados</span>
              <Select value={targetState} onValueChange={setTargetState}>
                <SelectTrigger aria-label="Nuevo estado" className="w-full bg-background sm:ml-auto sm:w-56">
                  <SelectValue placeholder="Pasar a estado…" />
                </SelectTrigger>
                <SelectContent>
                  {fleet.states.map((state) => (
                    <SelectItem key={state.id} value={String(state.id)}>
                      {state.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button onClick={changeState} disabled={!targetState || fleet.changeState.isPending}>
                Cambiar estado
              </Button>
            </div>
          )}

          {fleet.loading ? (
            <div className="space-y-2">
              <Skeleton className="h-9" />
              <Skeleton className="h-9" />
              <Skeleton className="h-9" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <DataTable
                columns={columns}
                data={fleet.kegs}
                hasRecords={fleet.totalItems > 0 || fleet.hasActiveFilters}
                emptyMessage="Todavía no hay barriles. Agregá los que tiene la cervecería."
                noResultsMessage="Ningún barril coincide con los filtros."
              />
            </div>
          )}

          {fleet.totalItems > 0 && (
            <div className="flex justify-center">
              <TablePagination
                page={fleet.page}
                totalPages={fleet.totalPages}
                totalItems={fleet.totalItems}
                pageSize={fleet.pageSize}
                onChangePage={fleet.changePage}
              />
            </div>
          )}
        </CardContent>
      </Card>

      <RegisterKegsDialog
        key={registering}
        open={registering}
        onOpenChange={setRegistering}
        capacities={fleet.capacities}
        states={fleet.states}
        locations={fleet.locations}
        saving={fleet.register.isPending}
        onSubmit={register}
      />
    </div>
  )
}
