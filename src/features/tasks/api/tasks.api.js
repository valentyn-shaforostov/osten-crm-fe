import { crmDateTimePayload } from "@/features/calendar/utils/calendarDates";
import { apiClient } from "@/api/client";
import { endpoints } from "@/api/endpoints";
import { listResult, unwrap } from "@/lib/api-data";

const path = (id) => `${endpoints.tasks}/${encodeURIComponent(id)}`;
function normalizeTask(task) { return task ? { ...task, client_name: task.client?.name } : task; }
function normalizeListParams(params = {}) {
  const next = { ...params };
  const sortable = new Set(["created_at", "updated_at", "due_at", "priority", "status"]);
  if (!sortable.has(String(next.sort || "").replace(/^-/, ""))) {
    delete next.sort;
    delete next.order;
  }
  const bounds = [
    ["due_from", "00:00:00"], ["due_to", "23:59:59.999"],
    ["created_from", "00:00:00"], ["created_to", "23:59:59.999"],
  ];
  for (const [key, time] of bounds) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(next[key] || "")) next[key] = crmDateTimePayload(`${next[key]}T${time}`);
  }
  return next;
}
export async function getTasks(params, { signal, serverTotalOnly } = {}) { const result = listResult(await apiClient.get(endpoints.tasks, { params: normalizeListParams(params), signal }), "tasks", { serverTotalOnly }); return { ...result, items: result.items.map(normalizeTask) }; }
export async function getTask(id) { return normalizeTask(unwrap(await apiClient.get(path(id), { params: { cache_bust: Date.now() }, headers: { "Cache-Control": "no-cache" } }), ["task"])); }
export async function createTask(data) { return unwrap(await apiClient.post(endpoints.tasks, data), ["task"]); }
export async function updateTask(id, data) { return unwrap(await apiClient.patch(path(id), data), ["task"]); }
export async function changeTaskStatus(id, status) { return unwrap(await apiClient.patch(`${path(id)}/status`, { status }), ["task"]); }
export async function changeTaskAssignee(id, assignee_id) { const task = unwrap(await apiClient.patch(`${path(id)}/assignee`, { assignee_id }), ["task"]); const returnedId = task?.assignee_id ?? task?.assignee?.id ?? null; if (String(returnedId) !== String(assignee_id)) throw new Error("Backend не підтвердив зміну виконавця. Оновіть сторінку та повторіть спробу."); return normalizeTask(task); }
export async function archiveTask(id) { return unwrap(await apiClient.post(`${path(id)}/archive`), ["task"]); }
export async function restoreTask(id) { return unwrap(await apiClient.post(`${path(id)}/restore`), ["task"]); }
export async function getTaskHistory(id, params) { return listResult(await apiClient.get(`${path(id)}/history`, { params }), "history"); }
export async function getTaskDashboard(params) { return unwrap(await apiClient.get(`${endpoints.tasks}/dashboard`, { params })); }
export async function getTaskCalendar(params) { return listResult(await apiClient.get(`${endpoints.tasks}/calendar`, { params }), "items"); }
export async function getChecklist(id) { return listResult(await apiClient.get(`${path(id)}/checklist`), "checklist"); }
export async function createChecklistItem(id, data) { return unwrap(await apiClient.post(`${path(id)}/checklist`, data), ["item", "checklist_item"]); }
export async function updateChecklistItem(id, itemId, data) { return unwrap(await apiClient.patch(`${path(id)}/checklist/${encodeURIComponent(itemId)}`, data), ["item", "checklist_item"]); }
export async function deleteChecklistItem(id, itemId) { await apiClient.delete(`${path(id)}/checklist/${encodeURIComponent(itemId)}`); }
export async function getComments(id, params) { return listResult(await apiClient.get(`${path(id)}/comments`, { params }), "comments"); }
export async function createComment(id, text) { return unwrap(await apiClient.post(`${path(id)}/comments`, { text }), ["comment"]); }
export async function updateComment(id, commentId, text) { return unwrap(await apiClient.patch(`${path(id)}/comments/${encodeURIComponent(commentId)}`, { text }), ["comment"]); }
export async function deleteComment(id, commentId) { await apiClient.delete(`${path(id)}/comments/${encodeURIComponent(commentId)}`); }
export async function getTimeEntries(id, params) { return listResult(await apiClient.get(`${path(id)}/time-entries`, { params }), "time_entries"); }
export async function createTimeEntry(id, data) { return unwrap(await apiClient.post(`${path(id)}/time-entries`, data), ["time_entry"]); }
export async function updateTimeEntry(entryId, data) { return unwrap(await apiClient.patch(`/time-entries/${encodeURIComponent(entryId)}`, data), ["time_entry"]); }
export async function deleteTimeEntry(entryId) { await apiClient.delete(`/time-entries/${encodeURIComponent(entryId)}`); }
export async function getActiveTimers() { return unwrap(await apiClient.get("/time-tracking/active"), ["items"]); }
export async function startTimer(data) { return unwrap(await apiClient.post("/time-tracking/start", data), ["time_entry"]); }
export async function stopTimer(timerId) { return unwrap(await apiClient.post(`/time-tracking/${encodeURIComponent(timerId)}/stop`), ["time_entry"]); }
