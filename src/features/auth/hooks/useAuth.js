import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { clearCsrfToken, onSessionExpired } from "@/api/client";
import * as authApi from "@/features/auth/api/auth.api";

export const authQueryKey = ["auth", "me"];

export async function clearAuthenticatedState(queryClient) {
  clearCsrfToken();
  await queryClient.cancelQueries({ queryKey: authQueryKey });
  queryClient.setQueryData(authQueryKey, null);
  queryClient.setQueriesData({ queryKey: ["auth", "sessions"] }, []);
}

export function useAuth() {
  const queryClient = useQueryClient();
  const authQuery = useQuery({
    queryKey: authQueryKey,
    queryFn: authApi.getCurrentUser,
    retry: (failureCount, error) => error.status !== 401 && failureCount < 1,
    staleTime: 30_000,
  });

  useEffect(() => onSessionExpired(() => clearAuthenticatedState(queryClient)), [queryClient]);

  useEffect(() => {
    if (authQuery.data) authApi.fetchCsrfToken().catch(() => clearCsrfToken());
  }, [authQuery.data]);

  const loginMutation = useMutation({
    mutationFn: async (credentials) => {
      const user = await authApi.login(credentials);
      await authApi.fetchCsrfToken({ force: true });
      return user;
    },
    onSuccess: (user) => queryClient.setQueryData(authQueryKey, user),
  });

  const logoutMutation = useMutation({
    mutationFn: authApi.logout,
    onSettled: () => clearAuthenticatedState(queryClient),
  });

  const isUnauthenticated = authQuery.error?.status === 401 || authQuery.data === null;

  return {
    user: authQuery.data ?? null,
    isAuthenticated: Boolean(authQuery.data) && !authQuery.isError,
    isLoading: authQuery.isPending && !isUnauthenticated,
    login: loginMutation.mutateAsync,
    logout: logoutMutation.mutateAsync,
    isLoggingIn: loginMutation.isPending,
    isLoggingOut: logoutMutation.isPending,
    loginError: loginMutation.error,
  };
}
