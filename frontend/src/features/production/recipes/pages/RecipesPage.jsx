import { Plus } from "lucide-react"

import { Button } from "@/components/ui/Button"
import { FilterBar } from "@/components/shared/FilterBar"
import { TablePagination } from "@/components/shared/TablePagination"

import { RecipeFormDialog } from "../components/RecipeFormDialog"
import { RecipesTable } from "../components/RecipesTable"
import { useRecipesPage } from "../hooks/useRecipesPage"

export default function RecipesPage() {
  const page = useRecipesPage()

  return (
    <div className="flex flex-col gap-5 p-4 md:p-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Recetas</h1>
          <p className="text-sm text-muted-foreground">
            Consulta y administra las recetas de cerveza.
          </p>
        </div>
        <Button onClick={() => page.setCreateOpen(true)}>
          <Plus data-icon="inline-start" /> Nueva receta
        </Button>
      </header>

      <FilterBar
        search={page.search}
        searchPlaceholder="Buscar receta por nombre…"
        onSearchChange={page.changeSearch}
        filters={[
          {
            key: "status",
            placeholder: "Estado",
            value: page.status,
            onChange: page.changeStatus,
            options: [
              { value: "active", label: "Activa" },
              { value: "inactive", label: "Descontinuada" },
              { value: "all", label: "Todas" },
            ],
          },
        ]}
        hasActiveFilters={page.hasActiveFilters}
        onClearFilters={page.clearFilters}
      />

      {page.error && (
        <div role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          No se pudieron cargar las recetas.
        </div>
      )}

      <div className={page.loading ? "pointer-events-none opacity-60 transition-opacity" : ""}>
        <RecipesTable recipes={page.data} hasRecords={page.hasRecords} />
      </div>

      {page.totalItems > 0 && (
        <TablePagination
          page={page.page}
          totalPages={page.totalPages}
          totalItems={page.totalItems}
          pageSize={page.pageSize}
          onChangePage={page.changePage}
        />
      )}

      <RecipeFormDialog
        open={page.createOpen}
        onClose={() => page.setCreateOpen(false)}
        onSubmit={page.createRecipe}
        saving={page.saving}
      />
    </div>
  )
}
