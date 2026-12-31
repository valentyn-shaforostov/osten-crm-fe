import { CLIENT_TYPES } from "@/features/clients/constants/clientTypes";
import { PROJECT_STATUSES } from "@/features/projects/utils/projectLabels";
import { TASK_STATUSES, TASK_PRIORITIES } from "@/features/tasks/utils/taskLabels";
import { EVENT_STATUSES } from "@/features/events/utils/eventLabels";
import { LEAD_STATUSES, leadName, leadSourceLabel } from "@/features/leads/utils/leadFormatters";
import { PAYMENT_STATUSES } from "@/features/invoices/utils/invoiceLabels";

const person = value => value ? value.full_name || [value.last_name, value.first_name, value.middle_name].filter(Boolean).join(" ") || value.name || value.email || "" : "";
const column = (key, label, value = row => row[key]) => ({ key, label, value });
const id = column("id", "ID", row => row.id == null ? "" : String(row.id));
const created = column("created_at", "Дата створення");
const client = column("client", "Клієнт", row => row.client?.name || row.client_name || row.client_id);
const project = column("project", "Проєкт", row => row.project?.name || row.project_name || row.task?.project?.name || row.project_id);
const description = column("description", "Опис");
const currency = column("currency", "Валюта");
const archived = column("is_archived", "В архіві", row => Boolean(row.is_archived || row.archived_at));
const amount = (key, label) => column(key, label, row => {
  const value = row[key];
  if (value == null || value === "") return "";
  const text = String(value);
  // Keep amounts usable in Excel calculations without rounding long decimal strings.
  return /^-?\d+(?:\.\d+)?$/.test(text) && text.replace(/[^0-9]/g, "").length <= 15 ? Number(value) : text;
});
const status = labels => column("status", "Статус", row => labels[row.status] || row.status);

export const projectColumns = [id, column("project_number", "Номер"), column("name", "Назва"), client,
  column("manager", "Керівник", row => person(row.manager)), column("initiator", "Ініціатор", row => person(row.initiator)),
  column("practice", "Практика", row => row.practice?.name), column("stage", "Стадія", row => row.stage?.name),
  status(PROJECT_STATUSES), column("start_date", "Дата початку"), column("is_billable", "Оплачуваний"), description, created, archived];

export const clientColumns = [id, column("name", "Назва / ім’я"), column("client_type", "Тип клієнта", row => CLIENT_TYPES[row.client_type] || row.client_type),
  column("tax_code", "ЄДРПОУ / РНОКПП"), column("email", "Email"), column("phone", "Телефон"), column("address", "Адреса"),
  column("responsible", "Відповідальний", row => person(row.responsible_user) || row.responsible_user_name), created, archived];

export const contactColumns = [id, column("full_name", "ПІБ"), column("position", "Посада"), column("email", "Email"),
  column("phone", "Телефон"), column("is_primary", "Основний контакт"), column("notes", "Примітки")];

export const taskColumns = [id, column("task_number", "Номер", row => row.task_number || row.number), column("title", "Назва", row => row.title || row.name),
  client, project, status(TASK_STATUSES), column("priority", "Пріоритет", row => TASK_PRIORITIES[row.priority] || row.priority),
  column("assignee", "Виконавець", row => person(row.assignee)), column("assigner", "Постановник", row => person(row.assigner)),
  column("due_at", "Кінцевий строк"), description, created, archived];

export const leadColumns = [id, column("lead_number", "Номер", row => row.lead_number || row.number), column("name", "ПІБ / назва", leadName),
  column("email", "Email"), column("phone", "Телефон"), status(LEAD_STATUSES), column("stage", "Стадія", row => row.stage?.name),
  column("source", "Джерело", leadSourceLabel), column("responsible", "Відповідальний", row => person(row.responsible_user)), description, created, archived];

export const activityColumns = [id, column("activity_date", "Дата", row => row.activity_date || row.started_at),
  column("started_at", "Початок"), column("ended_at", "Завершення"), column("user", "Співробітник", row => person(row.user || row.employee)),
  project, column("task", "Завдання", row => row.task?.title || row.task?.name || row.task_title), description,
  column("activity_type", "Вид діяльності", row => row.activity_type?.name || row.activity_type_name), column("activity_type_id", "ID виду діяльності"),
  column("duration_seconds", "Фактичний час (сек.)"), column("rounded_seconds", "Округлений час (сек.)"), column("is_billable", "Оплачувана"), created];

export const eventColumns = [id, column("event_number", "Номер", row => row.event_number || row.number), column("title", "Назва", row => row.title || row.name),
  client, project, column("event_type", "Тип", row => row.event_type?.name), status(EVENT_STATUSES),
  column("starts_at", "Початок"), column("ends_at", "Завершення"), column("responsible", "Відповідальний", row => person(row.responsible_user)),
  column("location", "Місце"), description, created, archived];

export const invoiceColumns = [id, column("invoice_number", "Номер рахунку"), project, client,
  column("issue_date", "Дата виставлення"), column("due_date", "Термін оплати"), amount("amount", "Сума"), amount("paid_amount", "Оплачено"),
  amount("outstanding_amount", "Залишок"), currency, column("payment_status", "Статус оплати", row => PAYMENT_STATUSES[row.payment_status] || row.payment_status), created];

export const userColumns = [id, column("name", "ПІБ", person), column("email", "Email"), column("phone", "Телефон"),
  column("role", "Роль", row => row.role?.name || row.roles?.map(role => role.name).join(", ")),
  column("is_active", "Активний"), created];

const operationStatus = status({ voided: "Скасовано", confirmed: "Підтверджено" });
export const paymentColumns = [id, column("payment_date", "Дата"), client, project, column("invoice_number", "Рахунок", row => row.invoice?.invoice_number || row.invoice_number),
  amount("amount", "Сума"), currency, operationStatus, column("note", "Примітка", row => row.note || row.notes || row.description), created];
export const expenseColumns = [id, column("expense_date", "Дата"), column("category", "Категорія", row => row.category?.name || row.category_name),
  column("scope", "Тип витрати", row => row.scope === "project" ? "Проєкт" : "Фірма"), project, description,
  amount("amount", "Сума"), currency, operationStatus, created];
export const debtColumns = [column("invoice_id", "ID рахунку", row => String(row.invoice_id ?? row.id ?? "")), column("invoice_number", "Рахунок"), client, project,
  column("issue_date", "Дата виставлення"), column("due_date", "Термін оплати"), amount("invoice_amount", "Сума рахунку"),
  amount("confirmed_paid_amount", "Сплачено"), amount("outstanding_amount", "Залишок"), currency,
  column("payment_status", "Статус оплати", row => PAYMENT_STATUSES[row.payment_status] || row.payment_status)];

export const allActivityColumns = [
  column("time_entry_id", "ID", row => row.time_entry_id),
  column("work_date", "Дата"), column("user", "Співробітник", row => row.user?.name),
  client, project, column("task", "Завдання", row => row.task?.title), description,
  column("started_at", "Початок"), column("ended_at", "Завершення"),
  column("duration_seconds", "Фактичний час (сек.)"), column("duration_hours", "Фактичний час (год.)"),
];
