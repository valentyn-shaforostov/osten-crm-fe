import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as api from "../api/notifications.api";

export const notificationKeys = {
  all: ["notifications"],
  user: (id) => ["notifications", id],
  list: (id) => ["notifications", id, "list"],
  count: (id) => ["notifications", id, "unread-count"],
};

export function useUnreadNotificationsCount(userId) {
  return useQuery({ queryKey: notificationKeys.count(userId), queryFn: ({ signal }) => api.getUnreadCount(signal), enabled: Boolean(userId), refetchInterval: 30_000, refetchIntervalInBackground: false, refetchOnWindowFocus: "always", refetchOnReconnect: "always", retry: false });
}

export function useNotifications(userId, open) {
  return useInfiniteQuery({
    queryKey: notificationKeys.list(userId), enabled: Boolean(userId) && open,
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => api.getNotifications({ page: pageParam, page_size: 20 }, signal),
    getNextPageParam: (page) => page.page * page.page_size < page.total ? page.page + 1 : undefined,
    retry: false, refetchOnWindowFocus: "always", refetchOnReconnect: "always",
  });
}

export function useNotificationMutations(userId) {
  const client = useQueryClient();
  const refresh = () => client.invalidateQueries({ queryKey: notificationKeys.user(userId) });
  const options = { retry: false, onSuccess: refresh, onError: async (error) => {
    if (error.status === 403 || error.status === 404) {
      client.setQueryData(notificationKeys.list(userId), (old) => old ? { pages: [], pageParams: [] } : old);
      await refresh();
    }
  } };
  return {
    read: useMutation({ mutationFn: api.markRead, ...options }),
    unread: useMutation({ mutationFn: api.markUnread, ...options }),
    readAll: useMutation({ mutationFn: api.readAll, ...options }),
  };
}
