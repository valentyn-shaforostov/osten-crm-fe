import { zonedDateKey } from "@/features/calendar/utils/calendarDates";

export function localDateValue(date = new Date()) {
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

export function dayRange(dateValue) {
  const start = new Date(`${dateValue}T00:00:00`);
  const end = new Date(`${dateValue}T23:59:59.999`);
  return { started_from: start.toISOString(), started_to: end.toISOString() };
}

export function currentMonthRange(date = new Date()) {
  const month = zonedDateKey(date).slice(0, 7);
  const [year, number] = month.split("-").map(Number);
  const last = new Date(Date.UTC(year, number, 0)).getUTCDate();
  return { date_from: `${month}-01`, date_to: `${month}-${last}` };
}

export function activityProject(entry) { return entry.project || entry.task?.project || null; }
export function activityTask(entry) { return entry.task || null; }

export function activityDuration(seconds) {
  if (seconds == null) return "Не зазначено";
  const absolute = Math.abs(seconds);
  const hours = String(Math.floor(absolute / 3600)).padStart(2, "0");
  const minutes = String(Math.floor(absolute / 60) % 60).padStart(2, "0");
  const tail = absolute % 60 ? ` ${absolute % 60} с` : "";
  return `${seconds < 0 ? "−" : ""}${hours} год ${minutes} хв${tail}`;
}

export const canViewActivities = (hasPermission) =>
  ["time_entries.view_own", "time_entries.view_all", "time_entries.manage_all"].some(hasPermission);

export function canChangeActivity(hasPermission, actorId, entry, action) {
  return hasPermission("time_entries.manage_all") ||
    (Boolean(actorId) && actorId === entry.user_id && hasPermission(`time_entries.${action}_own`));
}

export function durationInput(seconds) {
  if (seconds == null) return "";
  const hours = Math.floor(seconds / 3600);
  const minutes = String(Math.floor(seconds / 60) % 60).padStart(2, "0");
  const tail = seconds % 60;
  return `${hours}:${minutes}${tail ? `:${String(tail).padStart(2, "0")}` : ""}`;
}

export function durationPayload(value) {
  if (!value.trim()) return null;
  const match = /^(\d+):([0-5]\d)(?::([0-5]\d))?$/.exec(value.trim());
  if (!match) return NaN;
  const seconds = Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3] || 0);
  return seconds <= 2147483647 ? seconds : NaN;
}

export function activityBillingLabel(entry) {
  return entry.is_billable == null ? "Не зазначено" : entry.is_billable ? "Так" : "Ні";
}
