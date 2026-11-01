import { apiClient } from "@/api/client";
import { endpoints } from "@/api/endpoints";
import { listResult, unwrap } from "@/lib/api-data";

const config = {
  practices: { endpoint: endpoints.projectPractices, key: "practices", item: "practice" },
  stages: { endpoint: endpoints.projectStages, key: "stages", item: "stage" },
};

export async function getCatalog(kind, params) { const item = config[kind]; return listResult(await apiClient.get(item.endpoint, { params }), item.key); }
export async function createCatalogItem(kind, data) { const item = config[kind]; return unwrap(await apiClient.post(item.endpoint, data), [item.item]); }
export async function updateCatalogItem(kind, id, data) { const item = config[kind]; return unwrap(await apiClient.patch(`${item.endpoint}/${encodeURIComponent(id)}`, data), [item.item]); }
