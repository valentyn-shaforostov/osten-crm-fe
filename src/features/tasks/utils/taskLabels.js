import { semanticPriorityStyle } from "@/lib/status";
import { semanticStatusStyle } from "@/lib/status";
export const TASK_STATUSES = { new: "Нова", in_progress: "В роботі", in_review: "На перевірці", waiting: "На очікуванні", canceled: "Скасована", completed: "Завершена" };
export const TASK_PRIORITIES = { low: "Низький", medium: "Середній", high: "Високий", urgent: "Терміновий" };
export const TASK_STATUS_OPTIONS = Object.entries(TASK_STATUSES).map(([value, label]) => ({ value, label }));
export const TASK_PRIORITY_OPTIONS = Object.entries(TASK_PRIORITIES).map(([value, label]) => ({ value, label }));

export function personName(person) {
  return [person?.last_name, person?.first_name, person?.middle_name].filter(Boolean).join(" ") || person?.name || person?.email || "—";
}

export function formatDuration(value) {
  const minutes = Math.max(0, Number(value) || 0);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours ? `${hours} год` : "", rest ? `${rest} хв` : ""].filter(Boolean).join(" ") || "0 хв";
}

export function statusStyle(status) { return semanticStatusStyle(status); }

export function priorityStyle(priority) { return semanticPriorityStyle(priority); }

export function taskMinutes(task, kind = "planned") {
  if (kind === "actual") return Math.round(task?.actual_minutes ?? (task?.actual_seconds || 0) / 60);
  return task?.planned_minutes ?? 0;
}
