import { semanticStatusStyle } from "@/lib/status";
export const PROJECT_STATUSES = {
  new: "Новий",
  in_progress: "В роботі",
  suspended: "В очікуванні",
  completed: "Завершений",
};

export const PROJECT_STATUS_OPTIONS = Object.entries(PROJECT_STATUSES).map(([value, label]) => ({ value, label }));

export const PROJECT_STATUS_STYLES = {
  new: "bg-lime-soft text-ink",
  in_progress: "bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200",
  suspended: "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200",
  completed: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200",
};

export function projectStatusLabel(status) { return PROJECT_STATUSES[status] || status || "Не вказано"; }
export function projectStatusStyle(status) { return semanticStatusStyle(status); }

export function personName(person) {
  return [person?.first_name, person?.last_name].filter(Boolean).join(" ") || person?.full_name || person?.email || "—";
}

export function projectEmployeeLabel(person) {
  if (!person) return "Не призначено";
  return person.is_active === false ? `${personName(person)} (Неактивний)` : personName(person);
}

export function catalogName(item) { return item?.name || "—"; }

export function historyLabel(event) {
  const labels = {
    "project.created": "Створено проєкт", "project.updated": "Оновлено дані проєкту",
    "project.status_changed": "Змінено статус",
    created: "Створено проєкт", project_created: "Створено проєкт",
    updated: "Оновлено дані проєкту", project_updated: "Оновлено дані проєкту",
    status_changed: "Змінено статус", manager_changed: "Змінено керівника проєкту",
    note_created: "Додано нотатку", note_updated: "Оновлено нотатку", note_deleted: "Видалено нотатку",
    archived: "Проєкт архівовано", restored: "Проєкт відновлено",
    "invoice.created": "Створено рахунок", "invoice.updated": "Змінено рахунок", "invoice.deleted": "Видалено рахунок",
    "invoice_act.created": "Створено акт виконаних робіт", "invoice_act.updated": "Змінено акт виконаних робіт", "invoice_act.deleted": "Видалено акт виконаних робіт",
    invoice_created: "Створено рахунок", invoice_updated: "Змінено рахунок", invoice_deleted: "Видалено рахунок",
  };
  return event?.description || labels[event?.event_type || event?.type || event?.action] || "Змінено дані проєкту";
}
