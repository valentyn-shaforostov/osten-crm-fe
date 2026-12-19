import { CRM_TIME_ZONE } from "@/features/calendar/utils/calendarDates";
import { apiClient } from "@/api/client";

export const xlsxType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const path = (id, suffix = "") => `/imports/${encodeURIComponent(id)}${suffix}`;

export async function uploadImport(kind, file, source) {
  const { data, status } = await apiClient.post(`/imports/${kind}`, await file.arrayBuffer(), {
    params: { source, ...(kind === "tasks-events" ? { timezone: CRM_TIME_ZONE } : {}) },
    headers: { "Content-Type": xlsxType, "X-Import-Filename": encodeURIComponent(file.name) },
    timeout: 60_000,
  });
  return { batch: data, repeated: status === 200 };
}

export async function readImport(id, view = "", params, signal) {
  const { data } = await apiClient.get(path(id, view ? `/${view}` : ""), { params, signal, timeout: 20_000 });
  return data;
}

export async function writeImport(id, action, revision, values, row) {
  const routes = {
    clients: ["patch", "/clients"],
    mappings: ["patch", "/mappings"],
    rules: ["put", "/rules"],
    override: ["put", `/rows/${row}/override`],
    confirm: ["post", "/confirm"],
    "auto-prepare": ["post", "/auto-prepare"],
    execute: ["post", "/execute"],
  };
  const [method, suffix] = routes[action];
  const { data, status } = await apiClient.request({
    method, url: path(id, suffix), data: { expected_revision: revision, ...values }, timeout: action === "execute" ? 65_000 : 30_000,
  });
  return { data, status };
}

export async function findPreviewRow(id, excelRow, total, signal) {
  let first = 1;
  let last = Math.ceil(total / 20);
  while (first <= last) {
    const page = Math.floor((first + last) / 2);
    const { items } = await readImport(id, "preview", { page, page_size: 20 }, signal);
    if (!items.length) return null;
    if (excelRow < items[0].excel_row) last = page - 1;
    else if (excelRow > items.at(-1).excel_row) first = page + 1;
    else return items.find((item) => item.excel_row === excelRow) || null;
  }
  return null;
}

// Only the dedicated review panels scan a subset or inventory. The ordinary preview reads one server page.
export async function readImportPages(id, view, params, signal, revision, maxPages = 50) {
  const items = [];
  const page_size = 100;
  for (let page = 1; page <= maxPages; page += 1) {
    const result = await readImport(id, view, { ...params, page, page_size }, signal);
    if (revision !== undefined && result.revision !== revision) {
      const error = new Error("The import batch changed");
      error.status = 409;
      throw error;
    }
    items.push(...result.items);
    if (items.length >= result.total) return items;
    if (!result.items.length) break;
  }
  throw new Error("Incomplete import inventory");
}

export async function readProjectImportRows(id, revision, signal) {
  const items = await readImportPages(id, "preview", {}, signal);
  const latest = await readImport(id, "", undefined, signal);
  if (latest.revision !== revision) {
    const error = new Error("The import batch changed");
    error.status = 409;
    throw error;
  }
  return items;
}

export async function listImports(kind, page, pageSize, signal) {
  const { data } = await apiClient.get("/imports", { params: { kind, page, page_size: pageSize }, signal });
  return data;
}

export async function deleteClientImport(id, revision) {
  await apiClient.delete(path(id, "/clients"), { params: { expected_revision: revision } });
}

export async function deleteWorkImport(id, revision) {
  await apiClient.delete(path(id, "/tasks-events"), { params: { expected_revision: revision } });
}

export async function deleteActivityImport(id, revision) {
  await apiClient.delete(path(id, "/activities"), { params: { expected_revision: revision } });
}
