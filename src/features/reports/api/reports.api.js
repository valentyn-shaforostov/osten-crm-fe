import { apiClient, ApiError, normalizeApiError } from "@/api/client";
import { apiFilters } from "../utils/reportFilters";

export async function getReport(path, params, signal) {
  const response = await apiClient.get(`/reports/${path}`, {
    params: apiFilters(path, params),
    signal,
  });
  return response.data;
}
const mimeTypes = {
  pdf: "application/pdf",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};
export function safeFilename(header, fallback, format) {
  let name;
  try {
    name = header?.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
    name = name
      ? decodeURIComponent(name)
      : header?.match(/filename="?([^";]+)"?/i)?.[1];
  } catch {
    name = null;
  }
  name = [...(name || fallback)]
    .map((char) =>
      char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127 ? "_" : char,
    )
    .join("")
    .replace(/[\\/:*?"<>|]/g, "_")
    .replace(/^\.+/, "")
    .trim()
    .slice(0, 180);
  return name.toLowerCase().endsWith(`.${format}`)
    ? name
    : `${fallback}.${format}`;
}
async function blobText(blob) {
  if (blob.text) return blob.text();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });
}
async function decodeBlobError(error) {
  if (error?.data instanceof Blob) {
    try {
      return normalizeApiError({
        response: {
          status: error.status,
          data: JSON.parse(await blobText(error.data)),
        },
      });
    } catch {
      /* Keep the normalized status without exposing binary data. */
    }
  }
  return error;
}
export async function exportReport(path, filters, format, signal) {
  let response;
  try {
    response = await apiClient.get(`/reports/${path}/export`, {
      params: apiFilters(`${path}/export`, { ...filters, format }),
      responseType: "blob",
      signal,
    });
  } catch (error) {
    throw await decodeBlobError(error);
  }
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
  const type = response.headers?.["content-type"] || response.data?.type || "";
  if (
    !(response.data instanceof Blob) ||
    type.split(";")[0].trim().toLowerCase() !== mimeTypes[format]
  ) {
    throw new ApiError("Не вдалося завантажити файл звіту", { status: 422 });
  }
  const signature = await blobText(response.data.slice(0, 8));
  if (
    !(format === "pdf"
      ? signature.startsWith("%PDF-")
      : signature.startsWith("PK"))
  ) {
    throw new ApiError("Файл звіту має некоректний формат", { status: 422 });
  }
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
  const url = URL.createObjectURL(response.data);
  const link = document.createElement("a");
  link.href = url;
  link.download = safeFilename(
    response.headers?.["content-disposition"],
    `osten_${path.split("/")[0]}_report`,
    format,
  );
  document.body.appendChild(link);
  try {
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
