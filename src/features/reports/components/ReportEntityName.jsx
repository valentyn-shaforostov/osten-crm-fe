import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { getProject } from "@/features/projects/api/projects.api";
import { getUser } from "@/features/users/api/users.api";
import { reportScope } from "../utils/reportFilters";
import { reportKeys } from "../hooks/useReports";

export function ReportEntityName({ type, id, name }) {
  const { user, hasPermission } = useAuth();
  const allowed = hasPermission(`${type}.view`);
  const query = useQuery({
    queryKey: reportKeys.report(reportScope(user), `entity/${type}/${id}`, {}),
    queryFn: () => type === "projects" ? getProject(id) : getUser(id),
    enabled: Boolean(id && allowed && !name),
    retry: false,
    staleTime: 60000,
  });
  if (!id && !name) return "—";
  const entity = query.data;
  const label = name || (type === "projects" ? entity?.name : entity?.full_name || [entity?.last_name, entity?.first_name, entity?.middle_name].filter(Boolean).join(" ") || entity?.name) || (query.isFetching ? "Завантаження…" : "Назву не надано");
  return allowed && id ? <Link className="font-semibold underline underline-offset-4 [overflow-wrap:anywhere]" to={`/${type}/${encodeURIComponent(id)}`}>{label}</Link> : label;
}
