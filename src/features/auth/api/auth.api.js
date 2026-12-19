import { apiClient, ensureCsrfToken } from "@/api/client";
import { endpoints } from "@/api/endpoints";

function userFrom(response) {
  return response.data?.user ?? response.data;
}

export async function login(credentials) {
  const response = await apiClient.post(endpoints.auth.login, credentials);
  return userFrom(response);
}

export async function getCurrentUser(signal) {
  const response = await apiClient.get(endpoints.auth.me, { signal });
  return userFrom(response);
}

export async function logout() {
  await apiClient.post(endpoints.auth.logout);
}

export function fetchCsrfToken(options) {
  return ensureCsrfToken(options);
}

export async function changePassword(data) {
  await apiClient.post(endpoints.auth.changePassword, data);
}

export async function forgotPassword(email) {
  await apiClient.post(endpoints.auth.forgotPassword, { email });
}

export async function resetPassword(data) {
  await apiClient.post(endpoints.auth.resetPassword, data);
}

export async function acceptInvitation(data) {
  await apiClient.post(endpoints.auth.acceptInvitation, data);
}

export async function getSessions() {
  const response = await apiClient.get(endpoints.auth.sessions);
  return response.data?.sessions ?? response.data;
}

export async function revokeSession(sessionId) {
  await apiClient.delete(`${endpoints.auth.sessions}/${encodeURIComponent(sessionId)}`);
}

export async function logoutAll() {
  await apiClient.post(endpoints.auth.logoutAll);
}
