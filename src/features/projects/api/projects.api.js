import { apiClient } from "@/api/client";
import { endpoints } from "@/api/endpoints";
import { listResult, unwrap } from "@/lib/api-data";

const path = (id) => `${endpoints.projects}/${encodeURIComponent(id)}`;

export async function getProjects(params, { signal } = {}) {
  return listResult(await apiClient.get(endpoints.projects, { params, signal }), "projects");
}

export async function getUnfinishedProjects({ page = 1, page_size: pageSize = 20, ...filters }, options) {
  const batchSize = 100;
  // The API supports an exact status filter. Walk the server's sorted pages
  // to fill the visible page, and subtract completed matches from the total.
  const completedCount = getProjects({ ...filters, status: "completed", page: 1, page_size: 1 }, options);
  if (page > 1 && !(await completedCount).total) {
    return getProjects({ ...filters, page, page_size: pageSize }, options);
  }
  const [visible, completed] = await Promise.all([
    getProjects({ ...filters, page: 1, page_size: batchSize }, options),
    completedCount,
  ]);
  const total = Math.max(0, visible.total - completed.total);
  const items = [];
  let skip = (page - 1) * pageSize;
  if (skip >= total) return { items, total, page, pageSize };

  let batch = visible;
  const lastBatch = Math.ceil(batch.total / batchSize);
  for (let batchPage = 1; batchPage <= lastBatch && batch.items.length; batchPage += 1) {
    for (const project of batch.items) {
      if (project.status === "completed") continue;
      if (skip > 0) skip -= 1;
      else items.push(project);
      if (items.length === pageSize) return { items, total, page, pageSize };
    }
    if (batchPage < lastBatch) {
      batch = await getProjects({ ...filters, page: batchPage + 1, page_size: batchSize }, options);
    }
  }
  return { items, total, page, pageSize };
}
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
