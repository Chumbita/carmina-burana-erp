import { useState } from "react"
import { Check, ChevronsUpDown } from "lucide-react"

import { cn } from "@/lib/utils"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/Command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/Popover"

const VARIANT_STYLES = {
  compact: {
    trigger:
      "flex h-8 w-full items-center justify-between rounded-md border border-input bg-background px-3 text-sm",
    triggerFocus: "focus:outline-none focus:ring-1 focus:ring-ring",
    triggerInvalid: "border-destructive",
    content: "w-80 p-0",
    chevron: "ml-2 size-3.5 shrink-0 opacity-50",
    searchPlaceholder: "Buscar insumo…",
    name: "text-sm font-medium leading-none",
    detail: "text-xs text-muted-foreground",
    separator: " · ",
  },
  default: {
    trigger:
      "flex h-9 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs",
    triggerFocus: "focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
    triggerInvalid: "border-destructive focus:ring-destructive/30",
    content: "w-96 p-0",
    chevron: "ml-1 size-3.5 shrink-0 opacity-50",
    searchPlaceholder: "Buscar…",
    name: "font-semibold text-base text-foreground",
    detail: "text-sm text-muted-foreground",
    separator: " - ",
  },
}

/**
 * Combobox presentacional de selección de insumos/productos.
 * No conoce formularios: recibe `value` y notifica `onChange`/`onSelect`.
 */
export function ItemCombobox({
  value,
  onChange,
  onSelect,
  items = [],
  itemIdKey = "item_id",
  placeholder = "Seleccionar…",
  invalid = false,
  variant = "default",
}) {
  const [open, setOpen] = useState(false)
  const styles = VARIANT_STYLES[variant] ?? VARIANT_STYLES.default
  const selected = items.find((item) => item[itemIdKey] === value)

  function handleSelect(item) {
    onChange(item[itemIdKey])
    if (onSelect) onSelect(item)
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-invalid={invalid}
          className={cn(
            styles.trigger,
            styles.triggerFocus,
            !selected && "text-muted-foreground",
            invalid && styles.triggerInvalid,
          )}
        >
          <span className="truncate text-left">
            {selected ? selected.name : placeholder}
          </span>
          <ChevronsUpDown className={styles.chevron} />
        </button>
      </PopoverTrigger>
      <PopoverContent className={styles.content} align="start">
        <Command>
          <CommandInput placeholder={styles.searchPlaceholder} />
          <CommandList>
            <CommandEmpty>Sin resultados.</CommandEmpty>
            <CommandGroup>
              {items.map((item) => (
                <CommandItem
                  key={item[itemIdKey]}
                  value={`${item.name} ${item.brand} ${item.item_type} ${item.uom_symbol}`}
                  onSelect={() => handleSelect(item)}
                >
                  <Check
                    className={cn(
                      "mr-2 size-4 shrink-0",
                      value === item[itemIdKey] ? "opacity-100" : "opacity-0",
                    )}
                  />
                  <span className="flex flex-col">
                    <span className={styles.name}>{item.name}</span>
                    <span className={styles.detail}>
                      {item.brand}
                      {styles.separator}
                      {item.item_type}
                      {styles.separator}
                      {item.uom_symbol}
                    </span>
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

export default ItemCombobox
