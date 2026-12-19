import { apiClient } from "@/api/client";
import { endpoints } from "@/api/endpoints";
import { unwrap } from "@/lib/api-data";

const root = endpoints.dashboard;
const body = (response) => response?.data?.data ?? response?.data;

export async function getDashboard(signal) { return unwrap(await apiClient.get(root, { signal }), ["dashboard", "configuration"]); }
export async function getWidgetCatalog() {
  const value = body(await apiClient.get(`${root}/widgets`));
  return Array.isArray(value) ? value : value?.widgets ?? value?.items ?? [];
}
export async function getWidget(code, params, signal) { return unwrap(await apiClient.get(`${root}/widgets/${encodeURIComponent(code)}`, { params, signal }), ["widget"]); }
export async function getPreferences() { return unwrap(await apiClient.get(`${root}/preferences`), ["preferences"]); }
export async function updatePreferences(data) { return unwrap(await apiClient.put(`${root}/preferences`, data), ["preferences"]); }
export async function getRoleWidgets(roleId) {
  const value = body(await apiClient.get(`${root}/roles/${encodeURIComponent(roleId)}/widgets`));
  return Array.isArray(value) ? value : value?.widgets ?? value?.widget_codes ?? [];
}
export async function updateRoleWidgets(roleId, widgets) {
  return unwrap(await apiClient.put(`${root}/roles/${encodeURIComponent(roleId)}/widgets`, { widgets }), ["role", "configuration"]);
}
