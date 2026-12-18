import { crmLocalDateTime, itemDateKey, itemTime, rangeDays, zonedDateKey } from "@/features/calendar/utils/calendarDates";

export function mapCalendarItems(items = [], range) {
  const seen = new Set();
  return items.flatMap((raw) => {
    const entityType = String(raw.entity_type || raw.type || "").toLowerCase();
    if (!["task", "event"].includes(entityType)) return [];
    const key = raw.calendar_id || `${entityType}:${raw.id}`;
    if (seen.has(key)) return [];
    seen.add(key);
    const item = { ...raw, entity_type: entityType, calendar_id: key };
    const dateKey = itemDateKey(item);
    if (!dateKey) return [];
    const first = { ...item, dateKey, time: itemTime(item) };
    if (!range || entityType !== "event" || !item.ends_at) return [first];

    const end = zonedDateKey(item.ends_at);
    if (end <= dateKey) return [first];
    return rangeDays(range.from, range.to).flatMap((day) => {
      if (day === dateKey) return [first];
      if (day <= dateKey || day > end || (day === end && crmLocalDateTime(item.ends_at).endsWith("T00:00:00"))) return [];
      return [{ ...first, dateKey: day, time: "00:00", calendar_id: `${key}:${day}`, continuation: true }];
    });
  });
}
