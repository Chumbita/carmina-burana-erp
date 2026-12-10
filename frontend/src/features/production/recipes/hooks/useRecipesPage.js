import { useCallback, useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { recipeService } from "@/lib/api/recipeService";
import { queryKeys } from "@/lib/query-keys";

const PAGE_SIZE = 20;
const DEFAULT_STATUS = "active";

export function useRecipesPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState(DEFAULT_STATUS);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(timer);
  }, [search]);

  const queryParams = {
    page,
    pageSize: PAGE_SIZE,
    q: debouncedSearch || undefined,
    status,
  };
  const recipesQuery = useQuery({
    queryKey: queryKeys.recipes.list({
      ...queryParams,
      q: queryParams.q ?? null,
    }),
    queryFn: () => recipeService.getPaginated(queryParams),
    placeholderData: keepPreviousData,
  });

  const changeSearch = useCallback((value) => {
    setSearch(value);
    setPage(1);
  }, []);

  const changeStatus = useCallback((value) => {
    setStatus(value);
    setPage(1);
  }, []);

  const clearFilters = useCallback(() => {
    setSearch("");
    setStatus(DEFAULT_STATUS);
    setPage(1);
  }, []);

  const openCreate = useCallback(
    () => navigate("/produccion/recetas/nueva-receta"),
    [navigate],
  );
  const data = recipesQuery.data;
  const hasActiveFilters = Boolean(search.trim() || status !== DEFAULT_STATUS);

  return {
    data: data?.data ?? [],
    error: recipesQuery.error ?? null,
    loading: recipesQuery.isFetching,
    page,
    pageSize: PAGE_SIZE,
    totalItems: data?.pagination?.total_items ?? 0,
    totalPages: data?.pagination?.total_pages ?? 0,
    search,
    status,
    hasActiveFilters,
    hasRecords: hasActiveFilters || (data?.pagination?.total_items ?? 0) > 0,
    openCreate,
    changePage: setPage,
    changeSearch,
    changeStatus,
    clearFilters,
  };
}
