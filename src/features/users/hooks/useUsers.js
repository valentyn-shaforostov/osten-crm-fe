import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as usersApi from "@/features/users/api/users.api";
import { authQueryKey } from "@/features/auth/hooks/useAuth";

export const userKeys = { all: ["users"], list: (filters) => ["users", filters], detail: (id) => ["users", id] };
export function useUsers(filters, options = {}) { return useQuery({ queryKey: userKeys.list(filters), queryFn: () => usersApi.getUsers(filters), ...options }); }
export function useUser(id) { return useQuery({ queryKey: userKeys.detail(id), queryFn: () => usersApi.getUser(id), enabled: Boolean(id) }); }

export function useUserMutations() {
  const client = useQueryClient();
  const refresh = async (user) => {
    await client.invalidateQueries({ queryKey: userKeys.all });
    await client.invalidateQueries({ queryKey: ["dashboard", "widget", "my_work_time"] });
    await client.invalidateQueries({ queryKey: ["dashboard", "widget", "team_workload"] });
    const me = client.getQueryData(authQueryKey);
    if (user?.id && me?.id === user.id) await client.invalidateQueries({ queryKey: authQueryKey });
  };
  return {
    create: useMutation({ mutationFn: usersApi.createUser, onSuccess: refresh }),
    update: useMutation({ mutationFn: ({ id, data }) => usersApi.updateUser(id, data), onSuccess: refresh }),
    status: useMutation({ mutationFn: ({ id, isActive }) => usersApi.updateUserStatus(id, isActive), onSuccess: refresh }),
    resend: useMutation({ mutationFn: usersApi.resendInvitation, onSuccess: refresh }),
  };
}
