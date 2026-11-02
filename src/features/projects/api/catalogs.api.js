import { apiClient } from "@/api/client";
import { endpoints } from "@/api/endpoints";
import { listResult, unwrap } from "@/lib/api-data";

const config = {
  practices: { endpoint: endpoints.projectPractices, key: "practices", item: "practice" },
  practiceTags: { endpoint: endpoints.projectPracticeTags, key: "tags", item: "tag" },
  stages: { endpoint: endpoints.projectStages, key: "stages", item: "stage" },
};

export async function getCatalog(kind, params) { const item = config[kind]; const response = await apiClient.get(item.endpoint, { params }); const result = listResult(response, item.key); if (kind === "practiceTags" && !result.items.length && Array.isArray(response.data?.practice_tags)) return { ...result, items: response.data.practice_tags, total: response.data.total ?? response.data.practice_tags.length }; return result; }
export async function getAllPracticeTags(params = {}) { return getCatalog("practiceTags", params); }
export async function createCatalogItem(kind, data) { const item = config[kind]; return unwrap(await apiClient.post(item.endpoint, data), [item.item]); }
export async function updateCatalogItem(kind, id, data) { const item = config[kind]; return unwrap(await apiClient.patch(`${item.endpoint}/${encodeURIComponent(id)}`, data), [item.item]); }
export async function deleteCatalogItem(kind, id) { await apiClient.delete(`${config[kind].endpoint}/${encodeURIComponent(id)}`); }
