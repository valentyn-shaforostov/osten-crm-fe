import { useAuth } from "@/features/auth/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { getCatalog } from "@/features/projects/api/catalogs.api";
import { getClient } from "@/features/clients/api/clients.api";
import { getUser } from "@/features/users/api/users.api";
import { projectEmployeeLabel } from "@/features/projects/utils/projectLabels";
import { linkClass } from "./model";

export function EmployeeName({ id, fallback, inactive }) {
  const { hasPermission } = useAuth();
  const query = useQuery({
    queryKey: ["import-directory", "employee", id], queryFn: () => getUser(id),
    enabled: Boolean(id) && hasPermission("users.view") && !fallback, retry: false, staleTime: 60_000,
  });
  return id ? (query.data ? projectEmployeeLabel(query.data) : <>{fallback || id.slice(0, 8)}{inactive && <span className="block text-xs text-copy-muted">Неактивний</span>}</>) : "Не призначено";
}

export function ClientReference({ id, fallback, resolve }) {
  const { hasPermission } = useAuth();
  const canView = hasPermission("clients.view");
  const query = useQuery({
    queryKey: ["import-directory", "client-card", id], queryFn: () => getClient(id),
    enabled: Boolean(resolve && id && canView), retry: false, staleTime: 60_000,
  });
  const label = query.data?.name || fallback || id.slice(0, 8);
  return canView ? <Link className={linkClass} to={`/clients/${encodeURIComponent(id)}`}>{label}</Link> : label;
}


export function CatalogNames({ kind, ids, fallback }) {
  const { hasPermission } = useAuth();
  const query = useQuery({
    queryKey: ["import-directory", "catalog", kind], queryFn: () => getCatalog(kind),
    enabled: ids.length > 0 && !fallback && hasPermission("projects.view"), retry: false, staleTime: 60_000,
  });
  if (!ids.length) return "—";
  return fallback || ids.map((id) => query.data?.items.find((item) => item.id === id)?.name || id.slice(0, 8)).join(", ");
}
