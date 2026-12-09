import { useNavigate } from "react-router-dom"

import { Badge } from "@/components/ui/Badge"
import { DataTable } from "@/components/shared/DataTable"
import { formatDecimal } from "@/lib/utils/formatters"

import { formatRecipeDate, getRecipeStatusLabel } from "../dto/recipe.dto"

export function RecipesTable({ recipes, hasRecords }) {
  const navigate = useNavigate()

  const columns = [
    {
      header: "Cerveza",
      accessor: "beer_name",
      render: (name) => <span className="font-medium text-primary">{name}</span>,
    },
    { header: "Versión", accessor: "version" },
    {
      header: "Estado",
      accessor: "is_active",
      render: (isActive) => (
        <Badge variant={isActive ? "default" : "secondary"}>
          {getRecipeStatusLabel(isActive)}
        </Badge>
      ),
    },
    {
      header: "Rendimiento de referencia",
      accessor: "reference_quantity",
      render: (_value, recipe) => `${formatDecimal(recipe.reference_quantity)} ${recipe.volume_uom_symbol}`,
    },
    {
      header: "Rendimiento esperado",
      accessor: "expected_quantity",
      render: (_value, recipe) => `${formatDecimal(recipe.expected_quantity)} ${recipe.volume_uom_symbol}`,
    },
    {
      header: "Vigente desde",
      accessor: "valid_from",
      render: formatRecipeDate,
    },
  ]

  function openRecipe(recipe) {
    navigate(`/produccion/recetas/${recipe.id}`)
  }

  return (
    <DataTable
      columns={columns}
      data={recipes}
      onRowClick={openRecipe}
      hasRecords={hasRecords}
      emptyMessage="Todavía no hay recetas registradas"
      noResultsMessage="No se encontraron recetas con esos filtros"
    />
  )
}
