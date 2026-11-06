import { crmDateTimePayload } from "@/features/calendar/utils/calendarDates";

export const EVENT_STATUSES = { planned: "Запланована", completed: "Відбулася", postponed: "Перенесена", canceled: "Скасована" };
export const EVENT_VIEWS = { mine: "Мої події", all: "Усі події", upcoming: "Майбутні", past: "Минулі", postponed: "Перенесені", canceled: "Скасовані", archived: "Архівні" };
export function eventDateTime(value) { if (!value) return "—"; const date = new Date(value); return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("uk-UA", { dateStyle: "medium", timeStyle: "short" }).format(date); }
export function eventPerson(person) { return [person?.last_name, person?.first_name, person?.middle_name].filter(Boolean).join(" ") || person?.name || person?.email || "—"; }
export function statusStyle(status) { return status === "completed" ? "bg-emerald-100 text-emerald-800" : status === "canceled" ? "bg-slate-200 text-copy-muted" : status === "postponed" ? "bg-amber-100 text-amber-800" : "bg-blue-100 text-blue-800"; }
export function toLocalDateTime(value) { if (!value) return ""; const date = new Date(value); return Number.isNaN(date.getTime()) ? "" : new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16); }
export function localDateTimePayload(value) { return crmDateTimePayload(value); }
