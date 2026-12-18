import { semanticStatusStyle } from "@/lib/status";
import { CRM_TIME_ZONE, crmDateTimePayload, crmLocalDateTime } from "@/features/calendar/utils/calendarDates";

export const EVENT_STATUSES = { planned: "Запланована", completed: "Завершена", postponed: "Перенесена", canceled: "Скасована" };
export const EVENT_VIEWS = { mine: "Мої події", all: "Усі події", upcoming: "Майбутні", past: "Минулі", postponed: "Перенесені", canceled: "Скасовані", archived: "Архівні" };
export function eventDateTime(value) { if (!value) return "—"; const date = new Date(value); return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("uk-UA", { dateStyle: "medium", timeStyle: "short", timeZone: CRM_TIME_ZONE }).format(date); }
export function eventPerson(person) { return [person?.last_name, person?.first_name, person?.middle_name].filter(Boolean).join(" ") || person?.name || person?.email || "—"; }
export function statusStyle(status) { return semanticStatusStyle(status); }
export const toLocalDateTime = crmLocalDateTime;
export function localDateTimePayload(value) { return crmDateTimePayload(value); }

export function eventTypeLabel(event, types = []) {
  const embedded = event?.event_type;
  const id = event?.event_type_id || embedded?.id || embedded;
  return embedded?.name || event?.event_type_name || types.find(type => String(type.id) === String(id))?.name || "Не вказано";
}
