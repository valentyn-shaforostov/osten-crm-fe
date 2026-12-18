export const CRM_TIME_ZONE = "Europe/Kyiv";
export const UK_LOCALE = "uk-UA";


export function parseDateKey(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || "");
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

export function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function todayKey() { return zonedDateKey(new Date()); }

export function zonedParts(value) {
  if (value == null || value === "") return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CRM_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  }).formatToParts(date);
  return Object.fromEntries(parts.map(({ type, value: part }) => [type, part]));
}

export function zonedDateKey(value) {
  const p = zonedParts(value);
  return p ? `${p.year}-${p.month}-${p.day}` : "";
}

export function zonedTime(value) {
  const p = zonedParts(value);
  return p ? `${p.hour}:${p.minute}` : "";
}

export function itemDateKey(item) {
  const value = item.entity_type === "task" ? (item.due_at || item.end_date || item.date) : (item.starts_at || item.date);
  if (!value) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  return zonedDateKey(value);
}

export function itemTime(item) {
  if (item.is_all_day) return "";
  const value = item.entity_type === "task" ? item.due_at : item.starts_at;
  if (!value || /^\d{4}-\d{2}-\d{2}$/.test(value)) return "";
  return zonedTime(value);
}

export function addDays(key, amount) { const d = parseDateKey(key); d.setDate(d.getDate() + amount); return dateKey(d); }
export function startOfWeek(key) { const d = parseDateKey(key); const offset = (d.getDay() + 6) % 7; d.setDate(d.getDate() - offset); return dateKey(d); }
export function endOfWeek(key) { return addDays(startOfWeek(key), 6); }
export function startOfMonthGrid(key) { const d = parseDateKey(key); d.setDate(1); return startOfWeek(dateKey(d)); }
export function endOfMonthGrid(key) { const d = parseDateKey(key); d.setMonth(d.getMonth() + 1, 0); return endOfWeek(dateKey(d)); }

export function visibleRange(view, key) {
  if (view === "day") return { from: key, to: key };
  if (view === "month") return { from: startOfMonthGrid(key), to: endOfMonthGrid(key) };
  return { from: startOfWeek(key), to: endOfWeek(key) };
}

export function movePeriod(view, key, amount) {
  const date = parseDateKey(key);
  if (view === "month") {
    const originalDay = date.getDate();
    date.setDate(1);
    date.setMonth(date.getMonth() + amount);
    const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    date.setDate(Math.min(originalDay, lastDay));
  }
  else date.setDate(date.getDate() + amount * (view === "week" ? 7 : 1));
  return dateKey(date);
}

export function rangeDays(from, to) {
  const result = []; let cursor = parseDateKey(from); const end = parseDateKey(to);
  while (cursor <= end && result.length < 50) { result.push(dateKey(cursor)); cursor.setDate(cursor.getDate() + 1); }
  return result;
}

export function periodLabel(view, key) {
  const date = parseDateKey(key);
  if (view === "month") return new Intl.DateTimeFormat(UK_LOCALE, { month: "long", year: "numeric" }).format(date);
  if (view === "day") return new Intl.DateTimeFormat(UK_LOCALE, { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(date);
  const range = visibleRange(view, key); const start = parseDateKey(range.from); const end = parseDateKey(range.to);
  const fmt = new Intl.DateTimeFormat(UK_LOCALE, { day: "numeric", month: "short" });
  return `${fmt.format(start)} — ${new Intl.DateTimeFormat(UK_LOCALE, { day: "numeric", month: "short", year: "numeric" }).format(end)}`;
}

export function localDateTime(key, time = "") { return time ? `${key}T${time}` : key; }

export function crmDateTimePayload(value) {
  if (!value) return null;
  const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})(?::(\d{2})(\.\d{1,3})?)?$/.exec(value);
  if (!match) return null;
  const wallTime = `${match[1]}:${match[2] || "00"}`;
  const target = Date.parse(`${wallTime}${match[3] || ""}Z`);
  if (!Number.isFinite(target)) return null;
  const offsets = new Set([-24, 24].map((hours) => {
    const sample = target + hours * 3_600_000;
    const p = zonedParts(sample);
    return Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}Z`) - Math.floor(sample / 1000) * 1000;
  }));
  const matches = [...offsets].map((offset) => target - offset).filter((instant) => crmLocalDateTime(instant) === wallTime);
  return matches.length === 1 ? new Date(matches[0]).toISOString() : null;
}

export function crmLocalDateTime(value) {
  const p = zonedParts(value);
  return p ? `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}` : "";
}
