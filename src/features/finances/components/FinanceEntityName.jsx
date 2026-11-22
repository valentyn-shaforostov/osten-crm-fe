import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { apiClient } from "@/api/client";
import { unwrap } from "@/lib/api-data";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { financeScope } from "../utils/finance";
export function FinanceEntityName({ id, type }) {
  const { user, hasPermission: has } = useAuth();
  const allowed = has(`${type}.view`);
  const query = useQuery({
    queryKey: ["finances", financeScope(user), "entity", type, id],
    queryFn: async ({ signal }) =>
      unwrap(
        await apiClient.get(`/${type}/${encodeURIComponent(id)}`, { signal }),
        [type === "projects" ? "project" : "client"],
      ),
    enabled: Boolean(id && allowed),
    retry: false,
    staleTime: 60000,
  });
  if (!id) return "—";
  if (!allowed || query.isError) return "Запис недоступний";
  return (
    <Link className="underline" to={`/${type}/${encodeURIComponent(id)}`}>
      {query.data?.name ||
        (query.isFetching ? "Завантаження…" : "Відкрити запис")}
    </Link>
  );
}
