import { apiClient } from "@/api/client";
import { endpoints } from "@/api/endpoints";
import { listResult, unwrap } from "@/lib/api-data";

const path = (id) => `${endpoints.projects}/${encodeURIComponent(id)}`;

export async function getProjects(params) { return listResult(await apiClient.get(endpoints.projects, { params }), "projects"); }
export async function getProject(id) { return unwrap(await apiClient.get(path(id)), ["project"]); }
export async function createProject(data) { return unwrap(await apiClient.post(endpoints.projects, data), ["project"]); }
export async function updateProject(id, data) { return unwrap(await apiClient.patch(path(id), data), ["project"]); }
export async function updateProjectStatus(id, status) { return unwrap(await apiClient.patch(`${path(id)}/status`, { status }), ["project"]); }
export async function archiveProject(id) { return unwrap(await apiClient.post(`${path(id)}/archive`), ["project"]); }
export async function restoreProject(id) { return unwrap(await apiClient.post(`${path(id)}/restore`), ["project"]); }
export async function getProjectHistory(id, params) { return listResult(await apiClient.get(`${path(id)}/history`, { params }), "history"); }
export async function getProjectNotes(id, params) { return listResult(await apiClient.get(`${path(id)}/notes`, { params }), "notes"); }
export async function createProjectNote(id, data) { return unwrap(await apiClient.post(`${path(id)}/notes`, data), ["note"]); }
export async function updateProjectNote(id, noteId, data) { return unwrap(await apiClient.patch(`${path(id)}/notes/${encodeURIComponent(noteId)}`, data), ["note"]); }
export async function deleteProjectNote(id, noteId) { await apiClient.delete(`${path(id)}/notes/${encodeURIComponent(noteId)}`); }
