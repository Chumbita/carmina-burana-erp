import { useEffect, useMemo } from "react"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

import { createProductionSchema } from "../schemas/production.schema"
import { hasValidRecipe, scaleBomLines } from "../dto/production.dto"

/**
 * Estado y cálculos del formulario de planificación de producción.
 * La presentación pura vive en los subcomponentes de `ProductionForm`.
 */
export function useProductionForm({
  defaultValues,
  onSubmit,
  selectedBom = null,
  bomLoading = false,
  onItemChange,
  onQuantityChange,
}) {
  const schema = createProductionSchema()

  const {
    handleSubmit,
    control,
    setValue,
    formState: { errors, isDirty, isValid },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      item_id: defaultValues?.item_id ?? undefined,
      bom_id: defaultValues?.bom_id ?? undefined,
      planned_quantity: defaultValues?.planned_quantity ?? 1,
      schedule_date: defaultValues?.schedule_date ?? "",
      description: defaultValues?.description ?? "",
    },
    mode: "onChange",
  })

  const selectedItemId = useWatch({ control, name: "item_id" })
  const isItemSelected = selectedItemId !== undefined && selectedItemId !== null

  const plannedQuantity = useWatch({ control, name: "planned_quantity" }) || 0
  const scheduleDate = useWatch({ control, name: "schedule_date" })
  const isDateSelected = Boolean(scheduleDate)

  const selectedBomLines = useMemo(
    () => scaleBomLines(selectedBom, plannedQuantity),
    [selectedBom, plannedQuantity],
  )

  const canSubmitRecipe = hasValidRecipe({ isItemSelected, bomLoading, selectedBom })

  function handleItemChange(value, onChange) {
    const itemId = value === "placeholder" ? undefined : Number(value)
    onChange(itemId)

    if (onItemChange) {
      onItemChange(itemId)
    }

    if (!itemId) {
      setValue("bom_id", undefined, { shouldValidate: true })
    }
  }

  useEffect(() => {
    if (selectedBom?.id) {
      setValue("bom_id", Number(selectedBom.id), { shouldValidate: true })
      setValue("planned_quantity", Number(selectedBom.quantity || 0), {
        shouldValidate: true,
      })
    } else {
      setValue("bom_id", undefined, { shouldValidate: true })
      setValue("planned_quantity", 1, { shouldValidate: true })
    }
  }, [selectedBom, setValue])

  return {
    control,
    errors,
    isItemSelected,
    selectedBomLines,
    hasValidRecipe: canSubmitRecipe,
    isDirty,
    isValid,
    isDateSelected,
    handleItemChange,
    handleQuantityChange: onQuantityChange,
    submitHandler: handleSubmit(onSubmit),
  }
}

export default useProductionForm
