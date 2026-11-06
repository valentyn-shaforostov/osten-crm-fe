import { apiClient } from "@/api/client";
import { unwrap } from "@/lib/api-data";

function serialize(params) {
  const search = new URLSearchParams();
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value == null || value === "" || (Array.isArray(value) && !value.length)) return;
    (Array.isArray(value) ? value : [value]).forEach((entry) => search.append(key, entry));
  });
  return search.toString();
}

export async function getCalendar(params) {
  const response = await apiClient.get("/calendar", { params, paramsSerializer: { serialize } });
  const data = unwrap(response, ["calendar", "items"]);
  if (Array.isArray(data)) return data;
  return data?.items || [];
}
