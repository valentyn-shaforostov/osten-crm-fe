import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { getReport } from "../api/reports.api";
import { apiFilters, reportScope } from "../utils/reportFilters";
export const reportKeys = {
  all: ["reports"],
  report: (scope, path, filters) => ["reports", scope, path, filters],
};
export function useReport(path, filters, enabled = true) {
  const { user, isAuthenticated } = useAuth();
  const params = apiFilters(path, filters);
  return useQuery({
    queryKey: reportKeys.report(reportScope(user), path, params),
    queryFn: ({ signal }) => getReport(path, params, signal),
    enabled: enabled && isAuthenticated,
    retry: false,
    staleTime: 0,
  });
}
