import { apiClient } from "@/api/client";
import { endpoints } from "@/api/endpoints";
import { listResult, unwrap } from "@/lib/api-data";

export async function getUsers(params) { return listResult(await apiClient.get(endpoints.users, { params }), "users"); }
export async function getUser(userId) { return unwrap(await apiClient.get(`${endpoints.users}/${encodeURIComponent(userId)}`), ["user"]); }
export async function createUser(data) { return unwrap(await apiClient.post(endpoints.users, data), ["user"]); }
export async function updateUser(userId, data) { return unwrap(await apiClient.patch(`${endpoints.users}/${encodeURIComponent(userId)}`, data), ["user"]); }
export async function updateUserStatus(userId, isActive) { return unwrap(await apiClient.patch(`${endpoints.users}/${encodeURIComponent(userId)}/status`, { is_active: isActive }), ["user"]); }
export async function resendInvitation(userId) { return unwrap(await apiClient.post(`${endpoints.users}/${encodeURIComponent(userId)}/resend-invitation`), ["invitation", "user"]); }
