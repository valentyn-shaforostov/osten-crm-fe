import { activityImportsPath, canAccessActivityImports } from "./activityModel";
import { Link } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { canAccessWorkImports, workImportsPath, canAccessClientImports, canAccessProjectImports, clientImportsPath, projectImportsHome } from "./model";

export function ImportNavigation({ kind }) {
  const { hasPermission } = useAuth();
  const links = [
    canAccessClientImports(hasPermission) && ["clients", "Клієнти", clientImportsPath],
    canAccessProjectImports(hasPermission) && ["projects", "Проєкти", projectImportsHome],
    canAccessWorkImports(hasPermission) && ["tasks_events", "Завдання та події", workImportsPath],
    canAccessActivityImports(hasPermission) && ["activities", "Активності", activityImportsPath],
  ].filter(Boolean);

  return <header className="space-y-3">
    <h2 className="section-title">Імпорт даних</h2>
    <nav className="flex flex-wrap gap-2" aria-label="Категорії імпорту">
      {links.map(([key, label, to]) => <Link key={key} to={to} aria-current={kind === key ? "page" : undefined}
        className={`inline-flex min-h-11 items-center rounded-xl border border-outline px-4 text-sm font-semibold ${kind === key ? "bg-lime-soft" : "bg-surface"}`}>{label}</Link>)}
    </nav>
  </header>;
}
