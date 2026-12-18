import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { clearCsrfToken, onForbidden, onSessionExpired } from "@/api/client";
import * as authApi from "@/features/auth/api/auth.api";

export const authQueryKey = ["auth", "me"];

export async function clearAuthenticatedState(queryClient) {
  clearCsrfToken();
  for (const mutation of queryClient
    .getMutationCache()
    .findAll({ mutationKey: ["finances"] }))
    queryClient.getMutationCache().remove(mutation);
  await queryClient.cancelQueries({ queryKey: ["finances"] });
  queryClient.removeQueries({ queryKey: ["finances"] });
  await queryClient.cancelQueries({ queryKey: ["invoices"] });
  queryClient.removeQueries({ queryKey: ["invoices"] });
  await queryClient.cancelQueries({ queryKey: ["reports"] });
  queryClient.removeQueries({ queryKey: ["reports"] });
  await queryClient.cancelQueries({ queryKey: ["notifications"] });
  queryClient.removeQueries({ queryKey: ["notifications"] });
  await queryClient.cancelQueries({ queryKey: authQueryKey });
  queryClient.setQueryData(authQueryKey, null);
  queryClient.setQueriesData({ queryKey: ["auth", "sessions"] }, []);
  for (const key of ["imports", "import-directory", "activities", "activity-types"]) {
    await queryClient.cancelQueries({ queryKey: [key] });
    queryClient.removeQueries({ queryKey: [key] });
  }
}

export function useAuth() {
  const queryClient = useQueryClient();
  const authQuery = useQuery({
    queryKey: authQueryKey,
    queryFn: authApi.getCurrentUser,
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
        queryClient.invalidateQueries({ queryKey: authQueryKey }),
      ),
    [queryClient],
  );

  useEffect(() => {
    if (authQuery.data) authApi.fetchCsrfToken().catch(() => clearCsrfToken());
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
