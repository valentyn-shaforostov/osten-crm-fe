import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as api from "@/features/dashboard/api/dashboard.api";

export const dashboardKeys = {
  all: ["dashboard"],
  configuration: () => ["dashboard", "configuration"],
  catalog: () => ["dashboard", "catalog"],
  preferences: () => ["dashboard", "preferences"],
  widget: (code, params = {}) => ["dashboard", "widget", code, params],
  widgetRoot: (code) => ["dashboard", "widget", code],
  roleWidgets: (roleId) => ["dashboard", "role-widgets", roleId],
};

const retry = (count, error) => ![401, 403, 404, 422].includes(error?.status) && count < 1;
export const useDashboard = () => useQuery({ queryKey: dashboardKeys.configuration(), queryFn: ({ signal }) => api.getDashboard(signal), staleTime: 30_000, refetchOnWindowFocus: true, retry });
export const useDashboardCatalog = (enabled = true) => useQuery({ queryKey: dashboardKeys.catalog(), queryFn: api.getWidgetCatalog, enabled, staleTime: 300_000, retry });
export const useDashboardPreferences = (enabled = true) => useQuery({ queryKey: dashboardKeys.preferences(), queryFn: api.getPreferences, enabled, retry });
export const useDashboardWidget = (code, params, enabled = true) => useQuery({ queryKey: dashboardKeys.widget(code, params || {}), queryFn: ({ signal }) => api.getWidget(code, params, signal), enabled: enabled && Boolean(code), staleTime: 30_000, refetchOnWindowFocus: true, retry });
export const useRoleDashboardWidgets = (roleId, enabled = true) => useQuery({ queryKey: dashboardKeys.roleWidgets(roleId), queryFn: () => api.getRoleWidgets(roleId), enabled: enabled && Boolean(roleId), retry });

export function useDashboardMutations() {
  const client = useQueryClient();
  return {
    preferences: useMutation({ mutationFn: api.updatePreferences, onSuccess: async () => Promise.all([client.invalidateQueries({ queryKey: dashboardKeys.configuration() }), client.invalidateQueries({ queryKey: dashboardKeys.preferences() })]) }),
    roleWidgets: useMutation({ mutationFn: ({ roleId, widgets }) => api.updateRoleWidgets(roleId, widgets), onSuccess: async (_, variables) => Promise.all([client.invalidateQueries({ queryKey: dashboardKeys.roleWidgets(variables.roleId) }), client.invalidateQueries({ queryKey: dashboardKeys.configuration() })]) }),
  };
}
