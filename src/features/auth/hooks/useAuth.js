import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { clearApiSession, onForbidden, onSessionExpired } from "@/api/client";
import * as authApi from "@/features/auth/api/auth.api";

export const authQueryKey = ["auth", "me"];
export const sessionsQueryKey = ["auth", "sessions"];

export async function clearAuthenticatedState(queryClient) {
  clearApiSession();
  await queryClient.cancelQueries();
  queryClient.setQueryData(authQueryKey, null);
  queryClient.setQueriesData({ queryKey: sessionsQueryKey, exact: true }, []);
  queryClient.removeQueries({ predicate: ({ queryKey }) =>
    ![authQueryKey, sessionsQueryKey].some((key) =>
      queryKey.length === key.length && key.every((value, index) => value === queryKey[index]),
    ),
  });
  queryClient.getMutationCache().clear();
}

export function useAuth() {
  const queryClient = useQueryClient();
  const authQuery = useQuery({
    queryKey: authQueryKey,
    queryFn: ({ signal }) => authApi.getCurrentUser(signal),
    retry: (failureCount, error) => error.status !== 401 && failureCount < 1,
    staleTime: 30_000,
  });

  useEffect(
    () => onSessionExpired(() => clearAuthenticatedState(queryClient)),
    [queryClient],
  );
  useEffect(
    () =>
      onForbidden(() =>
        queryClient.invalidateQueries({ queryKey: authQueryKey }, { cancelRefetch: false }),
      ),
    [queryClient],
  );

  useEffect(() => {
    if (authQuery.data) authApi.fetchCsrfToken().catch(() => {});
  }, [authQuery.data]);

  const loginMutation = useMutation({
    mutationFn: async (credentials) => {
      await authApi.login(credentials);
      await authApi.fetchCsrfToken({ force: true });
      return authApi.getCurrentUser();
    },
    onSuccess: (user) => queryClient.setQueryData(authQueryKey, user),
  });

  const logoutMutation = useMutation({
    mutationFn: authApi.logout,
    onSuccess: () => clearAuthenticatedState(queryClient),
  });

  const isUnauthenticated =
    authQuery.error?.status === 401 || authQuery.data === null;
  const permissions = Array.isArray(authQuery.data?.permissions)
    ? authQuery.data.permissions
    : [];

  return {
    user: authQuery.data ?? null,
    isAuthenticated: Boolean(authQuery.data) && !authQuery.isError,
    isLoading: authQuery.isPending && !isUnauthenticated,
    login: loginMutation.mutateAsync,
    logout: logoutMutation.mutateAsync,
    isLoggingIn: loginMutation.isPending,
    isLoggingOut: logoutMutation.isPending,
    loginError: loginMutation.error,
    logoutError: logoutMutation.error,
    hasPermission: (permission) => permissions.includes(permission),
    isOwner: authQuery.data?.role?.code === "owner",
    refetch: authQuery.refetch,
  };
}
