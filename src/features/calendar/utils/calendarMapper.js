import { itemDateKey, itemTime } from "@/features/calendar/utils/calendarDates";

export function mapCalendarItems(items = []) {
  const seen = new Set();
  return items.flatMap((raw) => {
    const entityType = String(raw.entity_type || raw.type || "").toLowerCase();
    if (!['task', 'event'].includes(entityType)) return [];
    const key = raw.calendar_id || `${entityType}:${raw.id}`;
    if (seen.has(key)) return [];
    seen.add(key);
    const item = { ...raw, entity_type: entityType, calendar_id: key };
    return [{ ...item, dateKey: itemDateKey(item), time: itemTime(item) }];
  });
}
