import { useNavigate } from "react-router-dom";

import { Badge } from "@/components/ui/Badge";
import { DataTable } from "@/components/shared/DataTable";
import { formatDecimal } from "@/lib/utils/formatters";

import { formatRecipeListDate, getRecipeStatusLabel } from "../dto/recipe.dto";

export function RecipesTable({ recipes, hasRecords, page = 1, pageSize = 20 }) {
  const navigate = useNavigate();

  const columns = [
    {
      header: "Nro.",
      accessor: "id",
      render: (_value, _recipe, index) => (page - 1) * pageSize + index + 1,
    },
    {
      header: "Cerveza",
      accessor: "beer_name",
      render: (name) => (
        <span className="font-medium text-primary">{name}</span>
      ),
    },
    { header: "Versión", accessor: "version" },
    {
      header: "Estado",
      accessor: "is_active",
      render: (isActive) => (
        <Badge
          variant="outline"
          className={
            isActive
              ? "border-emerald-600 bg-emerald-600 text-white"
              : "border-slate-300 bg-slate-100 text-slate-700"
          }
        >
          {getRecipeStatusLabel(isActive)}
        </Badge>
      ),
    },
    {
      header: "Rendimiento teórico",
      accessor: "reference_quantity",
      render: (_value, recipe) =>
        `${formatDecimal(recipe.reference_quantity)} L`,
    },
    {
      header: "Rendimiento neto",
      accessor: "expected_quantity",
      render: (_value, recipe) =>
        `${formatDecimal(recipe.expected_quantity)} L`,
    },
    {
      header: "Vigente desde",
      accessor: "valid_from",
      render: formatRecipeListDate,
    },
  ];

  function openRecipe(recipe) {
    navigate(`/produccion/recetas/${recipe.id}`);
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
  );
}
