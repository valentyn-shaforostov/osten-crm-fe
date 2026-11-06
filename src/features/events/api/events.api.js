import { apiClient } from "@/api/client";
import { listResult, unwrap } from "@/lib/api-data";

const path = (id) => `/events/${encodeURIComponent(id)}`;
export const getEvents = async (params) => listResult(await apiClient.get("/events", { params }), "events");
export const getEvent = async (id) => unwrap(await apiClient.get(path(id)), ["event"]);
export const createEvent = async (data) => unwrap(await apiClient.post("/events", data), ["event"]);
export const updateEvent = async (id, data) => unwrap(await apiClient.patch(path(id), data), ["event"]);
export const changeEventStatus = async (id, status, result) => unwrap(await apiClient.patch(`${path(id)}/status`, { status, ...(result !== undefined ? { result } : {}) }), ["event"]);
export const assignEvent = async (id, responsible_user_id) => unwrap(await apiClient.patch(`${path(id)}/responsible`, { responsible_user_id }), ["event"]);
export const rescheduleEvent = async (id, data) => unwrap(await apiClient.post(`${path(id)}/reschedule`, data), ["event"]);
export const archiveEvent = async (id) => unwrap(await apiClient.post(`${path(id)}/archive`), ["event"]);
export const restoreEvent = async (id) => unwrap(await apiClient.post(`${path(id)}/restore`), ["event"]);
export const getEventHistory = async (id, params) => listResult(await apiClient.get(`${path(id)}/history`, { params }), "history");
export const getEventCalendar = async (params) => listResult(await apiClient.get("/events/calendar", { params }), "events");
export const getEventDashboard = async (params) => unwrap(await apiClient.get("/events/dashboard", { params }));
export const getEventTimeEntries = async (id, params) => listResult(await apiClient.get(`${path(id)}/time-entries`, { params }), "items");
export const createEventTimeEntry = async (id, data) => unwrap(await apiClient.post(`${path(id)}/time-entries`, data), ["time_entry"]);
