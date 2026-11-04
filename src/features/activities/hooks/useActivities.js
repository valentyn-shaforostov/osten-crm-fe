import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as api from "@/features/activities/api/activities.api";
import { projectKeys } from "@/features/projects/hooks/useProjects";
import { taskKeys } from "@/features/tasks/hooks/useTasks";

export const activityKeys = { all: ["activities"], mine: (params) => ["activities", "mine", params], mySummary: (params) => ["activities", "mine", "summary", params], project: (id, params) => ["activities", "project", id, params], projectRoot: (id) => ["activities", "project", id], projectSummary: (id, params) => ["activities", "project", id, "summary", params] };
export function useMyActivities(params, options = {}) { return useQuery({ queryKey: activityKeys.mine(params), queryFn: () => api.getMyActivities(params), ...options }); }
export function useMyActivitiesSummary(params, options = {}) { return useQuery({ queryKey: activityKeys.mySummary(params), queryFn: () => api.getMyActivitiesSummary(params), ...options }); }
export function useProjectActivities(projectId, params) { return useQuery({ queryKey: activityKeys.project(projectId, params), queryFn: () => api.getProjectActivities(projectId, params), enabled: Boolean(projectId) }); }
export function useProjectActivitiesSummary(projectId, params = {}) { return useQuery({ queryKey: activityKeys.projectSummary(projectId, params), queryFn: () => api.getProjectActivitiesSummary(projectId, params), enabled: Boolean(projectId) }); }
export function useCreateActivity() { const client = useQueryClient(); return useMutation({ mutationFn: api.createActivity, retry: false, onSuccess: async (entry, variables) => { const projectId = entry?.project_id || entry?.project?.id || variables.project_id; await Promise.all([client.invalidateQueries({ queryKey: activityKeys.all }), projectId && client.invalidateQueries({ queryKey: projectKeys.detail(projectId) }), client.invalidateQueries({ queryKey: taskKeys.dashboards() })]); } }); }
