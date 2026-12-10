// EntityDetailPage.jsx
import { Spinner } from "@/components/ui/Spinner";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EntityDetailProvider } from "./EntityDetailProvider";
import { useEntityDetail } from "./entityDetailContext";

function Header({ name, onBack = () => window.history.back(), backLabel = "Volver" }) {
  return (
    <header className="lg:col-span-2 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon" aria-label={backLabel} className="cursor-pointer" onClick={onBack}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-2xl font-semibold tracking-tight">{name}</h1>
      </div>
    </header>
  );
}

function SidebarRow({ label, value }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}

function Sidebar({ icon, children }) {
  return (
    <aside className="bg-card text-card-foreground rounded-lg border p-4 flex flex-col gap-4">
      {icon && (
        <div className="aspect-square bg-muted rounded-md flex items-center justify-center">
          {icon}
        </div>
      )}
      <div className="space-y-2">
        {children}
      </div>
    </aside>
  );
}


function Content({ children }) {
  return (
    <main className="bg-card text-card-foreground border rounded-md p-4 overflow-y-auto min-h-0">
      {children}
    </main>
  );
}

/**
 * History - Slot de composición puro.
 *
 * No conoce entidades ni tablas de dominio. La feature decide qué renderizar
 * dentro de él y recibe `refreshKey` vía render-prop para refrescar su contenido
 * cuando la entidad cambia.
 *
 * @param {React.ReactNode | ((args: { refreshKey: number }) => React.ReactNode)} children
 */
function History({ children }) {
  const { refreshKey } = useEntityDetail();

  return (
    <section className="lg:col-span-2">
      <h2 className="text-lg font-bold mb-4">Historial</h2>
      {typeof children === "function" ? children({ refreshKey }) : children}
    </section>
  );
}

function Actions({ children }) {
  return <div className="flex items-center gap-2">{children}</div>;
}

export function EntityDetailPage({ loading, error, children, layout = "detail" }) {
  if (loading) return <div className="flex items-center justify-center h-64"><Spinner /></div>;
  if (error) return <p>Ocurrió un error al cargar.</p>;

  const layoutClassName = layout === "stack"
    ? "space-y-6"
    : "grid grid-cols-1 grid-rows-[auto_auto_1fr_auto] lg:grid-cols-[240px_1fr] lg:grid-rows-[auto_1fr_auto] gap-6 h-full";

  return (
    <EntityDetailProvider>
      <div className={layoutClassName}>
        {children}
      </div>
    </EntityDetailProvider>
  );
}

Sidebar.Row = SidebarRow;
EntityDetailPage.Header = Header;
EntityDetailPage.Sidebar = Sidebar;
EntityDetailPage.Content = Content;
EntityDetailPage.History = History;
EntityDetailPage.Actions = Actions;
