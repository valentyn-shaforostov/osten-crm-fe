import { apiClient } from "@/api/client";

export const getNotifications = async (params, signal) => (await apiClient.get("/notifications", { params, signal })).data;
export const getUnreadCount = async (signal) => (await apiClient.get("/notifications/unread-count", { signal })).data;
export const markRead = async (id) => (await apiClient.patch(`/notifications/${encodeURIComponent(id)}/read`)).data;
export const markUnread = async (id) => (await apiClient.patch(`/notifications/${encodeURIComponent(id)}/unread`)).data;
export const readAll = async () => (await apiClient.post("/notifications/read-all")).data;
