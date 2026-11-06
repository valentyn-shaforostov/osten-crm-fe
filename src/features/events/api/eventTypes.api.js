import { apiClient } from "@/api/client";
import { listResult, unwrap } from "@/lib/api-data";

const root = "/events/types";
export const getEventTypes = async (params) => listResult(await apiClient.get(root, { params }), "event_types");
export const createEventType = async (data) => unwrap(await apiClient.post(root, data), ["event_type"]);
export const updateEventType = async (id, data) => unwrap(await apiClient.patch(`${root}/${encodeURIComponent(id)}`, data), ["event_type"]);
export const deleteEventType = async (id) => unwrap(await apiClient.delete(`${root}/${encodeURIComponent(id)}`), ["event_type"]);
