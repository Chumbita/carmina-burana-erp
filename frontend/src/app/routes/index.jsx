import { createBrowserRouter, Navigate } from "react-router-dom";
import { lazy } from "react";

// Layouts
import AppLayout from "@/components/layout/AppLayout";

// Guards
import AuthGuard from "./guards/AuthGuard";
import PublicGuard from "./guards/PublicGuard";

// Páginas con lazy loading
const DashboardPage = lazy(
  () => import("@/features/dashboard/pages/DashboardPage"),
);

//insumos pages
const SuppliesPage = lazy(
  () => import("@/features/inventory/supplies/pages/SuppliesPage"),
);

const InventoryDashboardPage = lazy(
  () => import("@/features/inventory/dashboard/pages/InventoryDashboardPage"),
);

const SupplyDetailPage = lazy(
  () => import("@/features/inventory/supplies/pages/SupplyDetailPage"),
);

const PackagingSupplyDetailPage = lazy(() =>
  import('@/features/inventory/supplies/pages/PackagingSupplyDetailPage')
);

const SupplyEntryPage = lazy(() =>
  import('@/features/inventory/supply-entry/pages/SupplyEntryPage')
);

const SuppliersPage = lazy(() =>
  import('@/features/inventory/suppliers').then((module) => ({
    default: module.SuppliersPage,
  })),
);

const SupplierDetailPage = lazy(() =>
  import('@/features/inventory/suppliers').then((module) => ({
    default: module.SupplierDetailPage,
  })),
);

const KegConfigPage = lazy(() =>
  import('@/features/kegs/config').then((module) => ({
    default: module.KegConfigPage,
  })),
);

const KegFillPage = lazy(() =>
  import('@/features/kegs/fill').then((module) => ({
    default: module.KegFillPage,
  })),
);

const KegDetailPage = lazy(() =>
  import('@/features/kegs/detail').then((module) => ({
    default: module.KegDetailPage,
  })),
);

const KegLabelsPage = lazy(() =>
  import('@/features/kegs/labels').then((module) => ({
    default: module.KegLabelsPage,
  })),
);

const KegFleetPage = lazy(() =>
  import('@/features/kegs/fleet').then((module) => ({
    default: module.KegFleetPage,
  })),
);

const BrandsPage = lazy(() =>
  import('@/features/inventory/brands').then((module) => ({
    default: module.BrandsPage,
  })),
);

const BrandDetailPage = lazy(() =>
  import('@/features/inventory/brands').then((module) => ({
    default: module.BrandDetailPage,
  })),
);

const ProductionPage = lazy(
  () => import("@/features/production/cookings/pages/ProductionPage"),
);

const ProductionOrderDetailPage = lazy(
  () => import("@/features/production/cookings/pages/ProductionOrderDetailPage"),
);

const SupplyEntryDetailPage = lazy(
  () =>
    import("@/features/inventory/supply-entry/pages/SupplyEntryDetailPage"),
);

// BOM pages
const BomsPage = lazy(() =>
  import('@/features/production/bom/pages/BomsPage')
)

const BomDetailPage = lazy(() =>
  import('@/features/production/bom/pages/BomDetailPage')
)

// Recipe pages
const RecipesPage = lazy(() =>
  import('@/features/production/recipes/pages/RecipesPage')
)
const RecipeCreatePage = lazy(() =>
  import('@/features/production/recipes/pages/RecipeCreatePage')
)
const RecipeDetailPage = lazy(() =>
  import('@/features/production/recipes/pages/RecipeDetailPage')
)

// Auth pages
const LoginPage = lazy(() =>
  import("@/features/auth").then((module) => ({ default: module.LoginPage })),
);

// User pages
const UserSettingsPage = lazy(() =>
  import("@/features/user").then((module) => ({
    default: module.UserSettingsPage,
  })),
);

// Error pages
const NotFoundPage = lazy(() => import("@/features/errors/pages/NotFoundPage"));

export const router = createBrowserRouter([
  {
    element: (
      <AuthGuard>
        <AppLayout />
      </AuthGuard>
    ),
    children: [
      {
        path: "/dashboard",
        element: <DashboardPage />,
      },
      {
        path: "/admin",
        children: [
          {
            path: "user/settings",
            element: <UserSettingsPage />,
          },
        ],
      },
      {
        path: "/produccion/bom",
        element: <BomsPage />,
      },
      {
        path: "/produccion/bom/:bomId",
        element: <BomDetailPage />,
      },
      {
        path: "/produccion/recetas",
        element: <RecipesPage />,
      },
      {
        path: "/produccion/recetas/nueva-receta",
        element: <RecipeCreatePage />,
      },
      {
        path: "/produccion/recetas/:recipeId",
        element: <RecipeDetailPage />,
      },
      {
        path: "/inventario/insumos",
        element: <SuppliesPage />,
      },
      {
        path: "/inventario/dashboard",
        element: <InventoryDashboardPage />,
      },
      {
        path: "/inventario/insumos/:supplyId",
        element: <SupplyDetailPage />,
      },
      {
        path: "/inventario/insumos/envases/:supplyId",
        element: <PackagingSupplyDetailPage />,
      },
      {
        path: "/inventario/ingreso-insumos",
        element: <SupplyEntryPage />,
      },
      {
        path: "/inventario/proveedores",
        element: <SuppliersPage />,
      },
      {
        path: "/inventario/proveedores/:supplierId",
        element: <SupplierDetailPage />,
      },
      {
        path: "/inventario/marcas",
        element: <BrandsPage />,
      },
      {
        path: "/inventario/marcas/:brandId",
        element: <BrandDetailPage />,
      },
      {
        path: "/inventario/ingreso-insumos/:entryId",
        element: <SupplyEntryDetailPage />,
      },
      {
        path: "/produccion/cocciones",
        element: <ProductionPage />,
      },
      {
        path: "/produccion/cocciones/nuevo",
        element: <ProductionPage />,
      },
      {
        path: "/produccion/cocciones/:orderId",
        element: <ProductionOrderDetailPage />,
      },
      {
        path: "/barriles",
        element: <KegFleetPage />,
      },
      {
        path: "/barriles/embarrilar",
        element: <KegFillPage />,
      },
      {
        path: "/barriles/etiquetas",
        element: <KegLabelsPage />,
      },
      {
        path: "/barriles/configuracion",
        element: <KegConfigPage />,
      },
      {
        path: "/barriles/:code",
        element: <KegDetailPage />,
      },
      {
        path: "/production/cookings",
        element: <ProductionPage />,
      },
    ],
  },
  {
    path: "/auth/login",
    element: (
      <PublicGuard>
        <LoginPage />
      </PublicGuard>
    ),
  },
  {
    path: "/",
    element: <Navigate to="/dashboard" />,
  },
]);
