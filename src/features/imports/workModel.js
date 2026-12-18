import { CRM_TIME_ZONE } from "@/features/calendar/utils/calendarDates";
import { EVENT_STATUSES, eventDateTime } from "@/features/events/utils/eventLabels";
import { TASK_STATUSES } from "@/features/tasks/utils/taskLabels";
import { dateLabel } from "@/features/work/fields";

export const workTypes = { task: "Завдання", event: "Подія" };
export const workStatuses = (type) => type === "event" ? EVENT_STATUSES : TASK_STATUSES;
export const workLinks = { client: "Клієнт", project: "Проєкт", employee: "Виконавець" };
export const workInFlight = (status) => ["confirmed", "importing"].includes(status);
export const workDate = (draft) => {
  const values = draft.entity_type === "event"
    ? [draft.starts_at, draft.ends_at].filter(Boolean).map(eventDateTime)
    : [draft.start_date, draft.end_date].filter(Boolean).map(dateLabel);
  return [...new Set(values)].join(" – ") || "Не зазначено";
};

export const workMetrics = (stats) => [
  ["Усього записів", stats.total_rows], ["Завдань", stats.tasks], ["Подій", stats.events],
  ["Готові до імпорту", stats.ready_rows], ["Потребують уточнення", stats.needs_mapping_rows],
  ["Заблоковані", stats.invalid_rows], ["Уже імпортовані", stats.already_imported], ["Виключені", stats.skipped_rows],
  ["Зіставлено клієнтів", stats.counts?.with_client_id], ["Зіставлено проєктів", stats.counts?.with_project_id],
  ["Без виконавця", stats.counts?.without_employee_id], ["З розрахунковим часом", stats.counts?.with_planned_minutes],
  ["Без розрахункового часу", stats.counts?.without_planned_minutes], ["З локацією", stats.counts?.with_location],
];

export const workTimezone = CRM_TIME_ZONE;

export function workEntityPath(type, id) {
  if (!id || !workTypes[type]) return null;
  return `/${type === "task" ? "tasks" : "events"}/${encodeURIComponent(id)}`;
}
