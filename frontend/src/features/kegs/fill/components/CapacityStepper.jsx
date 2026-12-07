import { Minus, Plus } from 'lucide-react'

import { Button } from '@/components/ui/Button'

export function CapacityStepper({ label, value, max, onChange }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-md border px-3 py-1.5">
      <span className="flex flex-col">
        <span className="text-sm font-medium">{label}</span>
        <span className="text-xs text-muted-foreground tabular-nums">{max} disponibles</span>
      </span>
      <div className="flex items-center gap-1">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={`Quitar un barril de ${label}`}
          disabled={value === 0}
          onClick={() => onChange(value - 1)}
        >
          <Minus />
        </Button>
        <span className="w-8 text-center text-sm font-semibold tabular-nums" aria-live="polite">
          {value}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={`Agregar un barril de ${label}`}
          disabled={value >= max}
          onClick={() => onChange(value + 1)}
        >
          <Plus />
        </Button>
      </div>
    </div>
  )
}
