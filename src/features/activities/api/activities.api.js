import { apiClient } from "@/api/client";
import { listResult, unwrap } from "@/lib/api-data";

function summaryResult(response) {
  const summary = unwrap(response, ["summary"]);
  return { ...summary, totalDurationSeconds: summary?.total_duration_seconds ?? summary?.duration_seconds ?? summary?.total_seconds ?? null };
}

export async function getMyActivities(params, signal) {
  return listResult(await apiClient.get("/activities/me", { params, signal }), "activities");
}

export async function getMyActivitiesSummary(params, signal) {
  return summaryResult(await apiClient.get("/activities/me/summary", { params, signal }));
}

export async function createActivity(data) {
  return unwrap(await apiClient.post("/activities", data), ["activity"]);
}

export async function getActivity(activityId, signal) {
  return unwrap(await apiClient.get(`/activities/${encodeURIComponent(activityId)}`, { signal }), ["activity"]);
}

export async function updateActivity(activityId, data) {
  return unwrap(await apiClient.patch(`/activities/${encodeURIComponent(activityId)}`, data), ["activity"]);
}

export async function deleteActivity(activityId) {
  await apiClient.delete(`/activities/${encodeURIComponent(activityId)}`);
}

export async function getProjectActivities(projectId, params, signal) {
  return listResult(await apiClient.get(`/projects/${encodeURIComponent(projectId)}/activities`, { params, signal }), "activities");
}

export async function getProjectActivitiesSummary(projectId, params, signal) {
  return summaryResult(await apiClient.get(`/projects/${encodeURIComponent(projectId)}/activities/summary`, { params, signal }));
}

export async function getActivityTypes(signal) {
  const { data } = await apiClient.get("/activity-types", { signal });
  return data;
}
