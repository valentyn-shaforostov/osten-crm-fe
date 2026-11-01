export const PROJECT_STATUSES = {
  new: "Новий",
  in_progress: "У роботі",
  suspended: "Призупинений",
  completed: "Завершений",
};

export const PROJECT_STATUS_OPTIONS = Object.entries(PROJECT_STATUSES).map(([value, label]) => ({ value, label }));

export function personName(person) {
  return [person?.first_name, person?.last_name].filter(Boolean).join(" ") || person?.full_name || person?.email || "—";
}

export function catalogName(item) { return item?.name || "—"; }

export function historyLabel(event) {
  const labels = {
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
