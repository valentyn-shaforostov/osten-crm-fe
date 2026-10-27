import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { authQueryKey } from "@/features/auth/hooks/useAuth";
import * as api from "@/features/roles/api/roles.api";

export const roleKeys = { all: ["roles"], detail: (id) => ["roles", id], assignedPermissions: (id) => ["roles", id, "permissions"], permissions: ["permissions"] };
export function useRoles() { return useQuery({ queryKey: roleKeys.all, queryFn: api.getRoles }); }
export function useRole(id) { return useQuery({ queryKey: roleKeys.detail(id), queryFn: () => api.getRole(id), enabled: Boolean(id), retry: (count, error) => error.status !== 404 && count < 1 }); }
export function useRolePermissions(id) { return useQuery({ queryKey: roleKeys.assignedPermissions(id), queryFn: () => api.getRolePermissions(id), enabled: Boolean(id), retry: (count, error) => error.status !== 404 && count < 1 }); }
export function usePermissions() { return useQuery({ queryKey: roleKeys.permissions, queryFn: api.getPermissions }); }
export function useRoleMutations() {
  const client = useQueryClient();
  const refreshLists = async () => {
    await client.invalidateQueries({ queryKey: roleKeys.all, exact: true });
    await client.invalidateQueries({ queryKey: ["users"] });
  };
  return {
    create: useMutation({ mutationFn: api.createRole, onSuccess: refreshLists }),
    update: useMutation({ mutationFn: ({ id, data }) => api.updateRole(id, data), onSuccess: async (_role, variables) => { await client.invalidateQueries({ queryKey: roleKeys.detail(variables.id), exact: true }); await refreshLists(); } }),
    permissions: useMutation({ mutationFn: ({ id, permissions }) => api.updateRolePermissions(id, permissions), onSuccess: async (_role, variables) => { await client.invalidateQueries({ queryKey: roleKeys.assignedPermissions(variables.id), exact: true }); await refreshLists(); await client.invalidateQueries({ queryKey: authQueryKey }); } }),
    remove: useMutation({ mutationFn: api.deleteRole, onSuccess: refreshLists }),
  };
}
