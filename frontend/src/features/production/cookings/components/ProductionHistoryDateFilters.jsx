import { Input } from "@/components/ui/Input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select"

/**
 * Filtros por criterio de fecha del historial de cocciones.
 */
export function ProductionHistoryDateFilters({
  dateField,
  dateFrom,
  dateTo,
  onDateFieldChange,
  onDateFromChange,
  onDateToChange,
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-2">
        <label className="text-sm text-muted-foreground whitespace-nowrap">Filtrar por:</label>
        <Select value={dateField} onValueChange={onDateFieldChange}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Seleccionar criterio" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="schedule_date">Fecha programada</SelectItem>
            <SelectItem value="completed_at">Fecha completada</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-center gap-2">
        <label className="text-sm text-muted-foreground whitespace-nowrap">Desde:</label>
        <Input
          type="date"
          value={dateFrom}
          onChange={(event) => onDateFromChange(event.target.value)}
          disabled={!dateField}
        />
      </div>
      <div className="flex items-center gap-2">
        <label className="text-sm text-muted-foreground whitespace-nowrap">Hasta:</label>
        <Input
          type="date"
          value={dateTo}
          onChange={(event) => onDateToChange(event.target.value)}
          disabled={!dateField}
        />
      </div>
    </div>
  )
}

export default ProductionHistoryDateFilters
