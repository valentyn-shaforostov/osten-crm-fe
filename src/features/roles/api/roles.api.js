import { apiClient } from "@/api/client";
import { endpoints } from "@/api/endpoints";
import { listResult, unwrap } from "@/lib/api-data";
import { permissionCode } from "@/lib/permissions";

function normalizeSelectedPermissions(role, responseBody) {
  const candidates = [
    role?.permissions,
    role?.permission_codes,
    role?.assigned_permissions,
    responseBody?.permissions,
    responseBody?.permission_codes,
    responseBody?.data?.permissions,
    responseBody?.data?.permission_codes,
  ];
  const selected = candidates.find((value) => Array.isArray(value) && value.length > 0)
    || candidates.find(Array.isArray)
    || [];
  return selected.map(permissionCode).filter(Boolean);
}

function normalizeRole(role, responseBody) {
  if (!role) return role;
  return { ...role, permissions: normalizeSelectedPermissions(role, responseBody) };
}

export async function getRoles() {
  const response = await apiClient.get(endpoints.roles);
  return listResult(response, "roles").items.map((role) => normalizeRole(role));
}
export async function getRole(id) {
  const response = await apiClient.get(`${endpoints.roles}/${encodeURIComponent(id)}`);
  const body = response.data;
  const role = body?.role ?? body?.data?.role ?? body?.data ?? body;
  return normalizeRole(role, body);
}
export async function createRole(data) { return unwrap(await apiClient.post(endpoints.roles, data), ["role"]); }
export async function updateRole(id, data) { return unwrap(await apiClient.patch(`${endpoints.roles}/${encodeURIComponent(id)}`, data), ["role"]); }
export async function updateRolePermissions(id, permissions) { return unwrap(await apiClient.put(`${endpoints.roles}/${encodeURIComponent(id)}/permissions`, { permissions }), ["role"]); }
export async function getRolePermissions(id) {
  const response = await apiClient.get(`${endpoints.roles}/${encodeURIComponent(id)}/permissions`);
  const body = response.data;
  const permissions = Array.isArray(body)
    ? body
    : body?.permissions
      ?? body?.permission_codes
      ?? body?.data?.permissions
      ?? body?.data?.permission_codes
      ?? body?.data
      ?? [];
  return (Array.isArray(permissions) ? permissions : []).map(permissionCode).filter(Boolean);
}
export async function deleteRole(id) { await apiClient.delete(`${endpoints.roles}/${encodeURIComponent(id)}`); }
export async function getPermissions() {
  return listResult(await apiClient.get(endpoints.permissions), "permissions").items
    .map((permission) => typeof permission === "string" ? permission : { ...permission, code: permissionCode(permission) })
    .filter((permission) => permissionCode(permission));
}
