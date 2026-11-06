import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as api from "@/features/tasks/api/tasks.api";

export const taskKeys = { all: ["tasks"], lists: () => ["tasks", "list"], list: (filters) => ["tasks", "list", filters], detail: (id) => ["tasks", "detail", id], checklist: (id) => ["tasks", id, "checklist"], comments: (id) => ["tasks", id, "comments"], historyRoot: (id) => ["tasks", id, "history"], history: (id, params) => params ? ["tasks", id, "history", params] : ["tasks", id, "history"], timeEntries: (id, params) => ["tasks", id, "time-entries", params], timeRoot: (id) => ["tasks", id, "time-entries"], dashboards: () => ["tasks", "dashboard"], dashboard: (params) => ["tasks", "dashboard", params], calendar: (params) => ["tasks", "calendar", params] };
export const timeTrackingKeys = { active: ["time-tracking", "active"] };
export function useTasks(filters, options = {}) { return useQuery({ queryKey: taskKeys.list(filters), queryFn: () => api.getTasks(filters), ...options }); }
export function useTask(id) { return useQuery({ queryKey: taskKeys.detail(id), queryFn: () => api.getTask(id), enabled: Boolean(id) }); }
export function useTaskChecklist(id) { return useQuery({ queryKey: taskKeys.checklist(id), queryFn: () => api.getChecklist(id), enabled: Boolean(id) }); }
export function useTaskComments(id) { return useQuery({ queryKey: taskKeys.comments(id), queryFn: () => api.getComments(id), enabled: Boolean(id) }); }
export function useTaskHistory(id, params = { page: 1, page_size: 10 }) { return useQuery({ queryKey: taskKeys.history(id, params), queryFn: () => api.getTaskHistory(id, params), enabled: Boolean(id), placeholderData: keepPreviousData }); }
export function useTaskTime(id, params = { page: 1, page_size: 20 }) { return useQuery({ queryKey: taskKeys.timeEntries(id, params), queryFn: () => api.getTimeEntries(id, params), enabled: Boolean(id), placeholderData: keepPreviousData }); }
export function useTaskDashboard(params, options = {}) { return useQuery({ queryKey: taskKeys.dashboard(params), queryFn: () => api.getTaskDashboard(params), ...options }); }
export function useTaskCalendar(params, options = {}) { return useQuery({ queryKey: taskKeys.calendar(params), queryFn: () => api.getTaskCalendar(params), ...options }); }
export function useActiveTimers(options = {}) { return useQuery({ queryKey: timeTrackingKeys.active, queryFn: api.getActiveTimers, refetchInterval: 30_000, ...options }); }

export function useTaskMutations(id) {
  const client = useQueryClient();
  const refresh = async () => { await Promise.all([client.invalidateQueries({ queryKey: taskKeys.lists() }), id && client.invalidateQueries({ queryKey: taskKeys.detail(id) }), id && client.invalidateQueries({ queryKey: taskKeys.historyRoot(id) })]); };
  const applyTaskResponse = async (task) => { if (id && task?.id) client.setQueryData(taskKeys.detail(id), (current) => ({ ...current, ...task })); await Promise.all([client.invalidateQueries({ queryKey: taskKeys.lists() }), id && client.invalidateQueries({ queryKey: taskKeys.historyRoot(id) })]); };
  const refreshPart = (key) => async () => { await Promise.all([refresh(), client.invalidateQueries({ queryKey: key })]); };
  const refreshStoppedTimer = async () => { await Promise.all([refresh(), client.invalidateQueries({ queryKey: timeTrackingKeys.active }), id && client.invalidateQueries({ queryKey: taskKeys.timeRoot(id) }), client.invalidateQueries({ queryKey: taskKeys.dashboards() })]); };
  return {
    create: useMutation({ mutationFn: api.createTask, onSuccess: refresh }), update: useMutation({ mutationFn: (data) => api.updateTask(id, data), onSuccess: refresh }),
    status: useMutation({ mutationFn: (status) => api.changeTaskStatus(id, status), onSuccess: applyTaskResponse }), assignee: useMutation({ mutationFn: (userId) => api.updateTask(id, { assignee_id: userId }), onSuccess: applyTaskResponse }),
    archive: useMutation({ mutationFn: () => api.archiveTask(id), onSuccess: refresh }), restore: useMutation({ mutationFn: () => api.restoreTask(id), onSuccess: refresh }),
    addChecklist: useMutation({ mutationFn: (data) => api.createChecklistItem(id, data), onSuccess: refreshPart(taskKeys.checklist(id)) }), updateChecklist: useMutation({ mutationFn: ({ itemId, data }) => api.updateChecklistItem(id, itemId, data), onSuccess: refreshPart(taskKeys.checklist(id)) }), deleteChecklist: useMutation({ mutationFn: apiId => api.deleteChecklistItem(id, apiId), onSuccess: refreshPart(taskKeys.checklist(id)) }),
    addComment: useMutation({ mutationFn: (text) => api.createComment(id, text), onSuccess: refreshPart(taskKeys.comments(id)) }), updateComment: useMutation({ mutationFn: ({ commentId, text }) => api.updateComment(id, commentId, text), onSuccess: refreshPart(taskKeys.comments(id)) }), deleteComment: useMutation({ mutationFn: commentId => api.deleteComment(id, commentId), onSuccess: refreshPart(taskKeys.comments(id)) }),
    addTime: useMutation({ mutationFn: (data) => api.createTimeEntry(id, data), onSuccess: refreshPart(taskKeys.timeRoot(id)) }), updateTime: useMutation({ mutationFn: ({ entryId, data }) => api.updateTimeEntry(entryId, data), onSuccess: refreshPart(taskKeys.timeRoot(id)) }), deleteTime: useMutation({ mutationFn: api.deleteTimeEntry, onSuccess: refreshPart(taskKeys.timeRoot(id)) }),
    startTimer: useMutation({ mutationFn: api.startTimer, onSuccess: refreshPart(timeTrackingKeys.active) }), stopTimer: useMutation({ mutationFn: api.stopTimer, onSuccess: refreshStoppedTimer }),
  };
}
