import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import * as authApi from "@/features/auth/api/auth.api";
import { clearAuthenticatedState } from "@/features/auth/hooks/useAuth";

export const sessionsQueryKey = ["auth", "sessions"];

export function useSessions() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const sessionsQuery = useQuery({
    queryKey: sessionsQueryKey,
    queryFn: authApi.getSessions,
    retry: (failureCount, error) => error.status !== 401 && failureCount < 1,
  });

  const revokeMutation = useMutation({
    mutationFn: ({ sessionId }) => authApi.revokeSession(sessionId),
    onSuccess: async (_, variables) => {
      if (variables.isCurrent) {
        await clearAuthenticatedState(queryClient);
        navigate("/login", { replace: true, state: { notice: "Поточний сеанс завершено" } });
      } else {
        await queryClient.invalidateQueries({ queryKey: sessionsQueryKey });
      }
    },
    onError: (error) => {
      if ([404, 409].includes(error.status)) queryClient.invalidateQueries({ queryKey: sessionsQueryKey });
    },
  });

  const logoutAllMutation = useMutation({
    mutationFn: authApi.logoutAll,
    onSuccess: async () => {
      await clearAuthenticatedState(queryClient);
      navigate("/login", { replace: true, state: { notice: "Усі активні сеанси завершено" } });
    },
  });

  return {
    sessions: Array.isArray(sessionsQuery.data) ? sessionsQuery.data : [],
    isLoading: sessionsQuery.isPending,
    error: sessionsQuery.error,
    revokeSession: revokeMutation.mutateAsync,
    revokeError: revokeMutation.error,
    isRevoking: revokeMutation.isPending,
    logoutAll: logoutAllMutation.mutateAsync,
    logoutAllError: logoutAllMutation.error,
    isLoggingOutAll: logoutAllMutation.isPending,
  };
}
