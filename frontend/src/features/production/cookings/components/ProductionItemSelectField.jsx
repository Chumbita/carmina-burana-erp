import { Controller } from "react-hook-form"

import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select"

/**
 * Selector "¿Qué se produce?" del formulario de producción.
 */
export function ProductionItemSelectField({
  control,
  manufacturableItems = [],
  optionsLoading = false,
  onItemChange,
}) {
  return (
    <Controller
      name="item_id"
      control={control}
      render={({ field }) => (
        <div className="flex flex-col gap-1 h-full justify-end">
          <label className="text-xs font-medium text-neutral-600 dark:text-muted-foreground">
            ¿Qué se produce?
          </label>
          <Select
            value={field.value !== undefined ? String(field.value) : "placeholder"}
            onValueChange={(value) => onItemChange(value, field.onChange)}
            disabled={optionsLoading}
          >
            <SelectTrigger className="h-9 text-xs px-3 w-full">
              <SelectValue placeholder="Seleccionar producto..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="placeholder" className="text-neutral-400 italic">
                Seleccionar producto...
              </SelectItem>
              <SelectGroup>
                <SelectLabel>Productos fabricables</SelectLabel>
                {manufacturableItems.map((item) => (
                  <SelectItem key={item.id} value={String(item.id)}>
                    {item.name}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      )}
    />
  )
}

export default ProductionItemSelectField
