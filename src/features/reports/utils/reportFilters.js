import contract from "../api/contract.json";
import { todayKey } from "@/features/calendar/utils/calendarDates";

export const REPORT_TABS = [
  ["time", "Робочий час", ["reports.time.view_own", "reports.time.view_all"]],
  ["employees", "Співробітники", ["reports.employees.view"]],
  ["projects", "Проєкти", ["reports.projects.view"]],
  ["events", "Події", ["reports.events.view"]],
  ["leads", "Потенційні клієнти", ["reports.leads.view"]],
  ["finances", "Фінанси", ["reports.finances.view"]],
];
export const allowedTabs = (has) =>
  REPORT_TABS.filter(
    ([type, , permissions]) =>
      permissions.some(has) && (type !== "leads" || has("leads.view")),
  );
export const hasTimeAccess = (has) =>
  has("reports.time.view_own") || has("reports.time.view_all");
const iso = (date) => date.toISOString().slice(0, 10);
export function presetRange(preset = "month", today = todayKey()) {
  const [y, m, d] = today.split("-").map(Number);
  if (preset === "today") return { date_from: today, date_to: today };
  if (preset === "week") {
    const day = new Date(Date.UTC(y, m - 1, d));
    day.setUTCDate(d - ((day.getUTCDay() + 6) % 7));
    const end = new Date(day);
    end.setUTCDate(day.getUTCDate() + 6);
    return { date_from: iso(day), date_to: iso(end) };
  }
  const month = m - 1 - (preset === "previous" ? 1 : 0);
  return {
    date_from: iso(new Date(Date.UTC(y, month, 1))),
    date_to: iso(new Date(Date.UTC(y, month + 1, 0))),
  };
}
export function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && iso(date) === value;
}
export function validateRange({ date_from: from, date_to: to }) {
  if (!validDate(from) || !validDate(to))
    return "Вкажіть коректні початкову та кінцеву дати";
  if (from > to) return "Початкова дата не може бути пізнішою за кінцеву";
  if ((Date.parse(to) - Date.parse(from)) / 86400000 + 1 > 366)
    return "Період звіту не може перевищувати 366 днів";
  return "";
}
export function endpointTemplate(path) {
  return path.replace(
    /^(employees|projects)\/[0-9a-f-]{36}(?=\/|$)/i,
    "$1/{" + (path.startsWith("employees") ? "user_id" : "project_id") + "}",
  );
}
export function apiFilters(path, values) {
  const fields = contract[endpointTemplate(path)] || {};
  return Object.fromEntries(
    Object.entries(values).filter(
      ([key, value]) =>
        Object.hasOwn(fields, key) && value !== "" && value != null,
    ),
  );
}
export function readFilters(params, type) {
  const path = endpointTemplate(type === "time" ? "time/entries" : type);
  const defaults = Object.fromEntries(
    Object.entries(contract[path] || {})
      .filter(([, schema]) => schema.default != null)
      .map(([key, schema]) => [key, schema.default]),
  );
  const result = {
    ...defaults,
    ...presetRange(),
    ...apiFilters(path, Object.fromEntries(params)),
  };
  for (const key of ["date_from", "date_to"])
    if (params.has(key)) result[key] = params.get(key);
  const page = Number(result.page);
  const pageSize = Number(result.page_size);
  result.page = Number.isSafeInteger(page) && page > 0 ? page : 1;
  result.page_size =
    Number.isFinite(pageSize) && pageSize > 0
      ? Math.min(100, Math.max(1, Math.floor(pageSize)))
      : 25;
  return result;
}
export function reportUrl(type, filters, extra = {}) {
  return `/reports/${type}?${new URLSearchParams({ ...apiFilters(type === "time" ? "time/entries" : type, extra), date_from: filters.date_from, date_to: filters.date_to })}`;
}
export function reportScope(user) {
  return `${user?.id || ""}:${[...(user?.permissions || [])].sort().join(",")}`;
}
