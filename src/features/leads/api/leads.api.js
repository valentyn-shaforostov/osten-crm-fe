import { apiClient } from "@/api/client";
import { endpoints } from "@/api/endpoints";
import { listResult, unwrap } from "@/lib/api-data";

const leadPath = (id) => `${endpoints.leads}/${encodeURIComponent(id)}`;
export const getLeads = async (params, { signal, serverTotalOnly } = {}) => listResult(await apiClient.get(endpoints.leads, { params, signal }), "leads", { serverTotalOnly });
export const getLead = async (id) => unwrap(await apiClient.get(leadPath(id)), ["lead"]);
export const createLead = async (data) => unwrap(await apiClient.post(endpoints.leads, data), ["lead"]);
export const updateLead = async (id, data) => unwrap(await apiClient.patch(leadPath(id), data), ["lead"]);
export const changeLeadStage = async (id, stageId) => unwrap(await apiClient.patch(`${leadPath(id)}/stage`, { stage_id: stageId }), ["lead"]);
export const changeLeadStatus = async (id, data) => unwrap(await apiClient.patch(`${leadPath(id)}/status`, data), ["lead"]);
export const assignLead = async (id, responsibleUserId) => unwrap(await apiClient.patch(`${leadPath(id)}/responsible`, { responsible_user_id: responsibleUserId || null }), ["lead"]);
export const archiveLead = async (id) => unwrap(await apiClient.post(`${leadPath(id)}/archive`), ["lead"]);
export const restoreLead = async (id) => unwrap(await apiClient.post(`${leadPath(id)}/restore`), ["lead"]);
export const getNotes = async (id, params) => listResult(await apiClient.get(`${leadPath(id)}/notes`, { params }), "notes");
export const createNote = async (id, data) => unwrap(await apiClient.post(`${leadPath(id)}/notes`, data), ["note"]);
export const updateNote = async (id, noteId, data) => unwrap(await apiClient.patch(`${leadPath(id)}/notes/${encodeURIComponent(noteId)}`, data), ["note"]);
export const deleteNote = async (id, noteId) => apiClient.delete(`${leadPath(id)}/notes/${encodeURIComponent(noteId)}`);
export const getHistory = async (id, params) => listResult(await apiClient.get(`${leadPath(id)}/history`, { params }), "history");
export const getConversion = async (id) => unwrap(await apiClient.get(`${leadPath(id)}/conversion`), ["conversion"]);
export async function getClientMatches(id) {
  const response = await apiClient.get(`${leadPath(id)}/conversion/client-matches`);
  const body = response.data ?? {};
  const nested = body.data && !Array.isArray(body.data) ? body.data : {};
  const items = Array.isArray(body) ? body : body.matches ?? body.client_matches ?? body.clients ?? body.items ?? nested.matches ?? nested.client_matches ?? nested.clients ?? nested.items ?? [];
  return { items: Array.isArray(items) ? items : [], total: body.total ?? nested.total ?? (Array.isArray(items) ? items.length : 0) };
}
export const convertLead = async (id, data) => unwrap(await apiClient.post(`${leadPath(id)}/conversion`, data), ["conversion"]);

const catalogPaths = { stages: endpoints.leadStages, rejectionReasons: endpoints.leadRejectionReasons, agencies: endpoints.leadAgencies };
export const getCatalog = async (type, params) => listResult(await apiClient.get(catalogPaths[type], { params }), type);
export const createCatalogItem = async (type, data) => unwrap(await apiClient.post(catalogPaths[type], data));
export const updateCatalogItem = async (type, id, data) => unwrap(await apiClient.patch(`${catalogPaths[type]}/${encodeURIComponent(id)}`, data));

export const getAgencyAttribution = async () => unwrap(await apiClient.get(endpoints.leadAgencyAttribution));
export const replaceAgencyAttribution = async (data) => unwrap(await apiClient.put(endpoints.leadAgencyAttribution, {
  fallback_agency_id: data.fallback_agency_id,
  rules: data.rules.map(({ agency_id, field, operator, pattern, priority, is_active }) => ({ agency_id, field, operator, pattern, priority: Number(priority), is_active })),
}));
