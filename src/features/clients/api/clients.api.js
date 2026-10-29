import { apiClient } from "@/api/client";
import { endpoints } from "@/api/endpoints";
import { listResult, unwrap } from "@/lib/api-data";

const path = (clientId) => `${endpoints.clients}/${encodeURIComponent(clientId)}`;

export async function getClients(params) { return listResult(await apiClient.get(endpoints.clients, { params }), "clients"); }
export async function getClient(clientId) { return unwrap(await apiClient.get(path(clientId)), ["client"]); }
export async function createClient(data) { return unwrap(await apiClient.post(endpoints.clients, data), ["client"]); }
export async function updateClient(clientId, data) { return unwrap(await apiClient.patch(path(clientId), data), ["client"]); }
export async function archiveClient(clientId) { return unwrap(await apiClient.post(`${path(clientId)}/archive`), ["client"]); }
export async function restoreClient(clientId) { return unwrap(await apiClient.post(`${path(clientId)}/restore`), ["client"]); }
export async function getClientContacts(clientId) { return listResult(await apiClient.get(`${path(clientId)}/contacts`), "contacts").items; }
export async function createClientContact(clientId, data) { return unwrap(await apiClient.post(`${path(clientId)}/contacts`, data), ["contact"]); }
export async function updateClientContact(clientId, contactId, data) { return unwrap(await apiClient.patch(`${path(clientId)}/contacts/${encodeURIComponent(contactId)}`, data), ["contact"]); }
export async function deleteClientContact(clientId, contactId) { await apiClient.delete(`${path(clientId)}/contacts/${encodeURIComponent(contactId)}`); }
