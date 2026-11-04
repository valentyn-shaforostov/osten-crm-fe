export const TASK_STATUSES = { new: "Нова", in_progress: "У роботі", in_review: "На перевірці", canceled: "Скасована", completed: "Завершена" };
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

export function statusStyle(status) {
  return status === "completed" ? "bg-emerald-100 text-emerald-800" : status === "canceled" ? "bg-slate-200 text-copy-muted" : status === "in_progress" ? "bg-blue-100 text-blue-800" : status === "in_review" ? "bg-amber-100 text-amber-800" : "bg-lime-soft text-ink";
}

export function priorityStyle(priority) {
  return priority === "urgent" ? "bg-red-100 text-danger" : priority === "high" ? "bg-amber-100 text-amber-800" : priority === "low" ? "bg-slate-200 text-copy-muted" : "bg-blue-100 text-blue-800";
}

export function taskMinutes(task, kind = "planned") {
  if (kind === "actual") return Math.round(task?.actual_minutes ?? (task?.actual_seconds || 0) / 60);
  return task?.planned_minutes ?? 0;
}
