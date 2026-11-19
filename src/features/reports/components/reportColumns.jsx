import { ReportEntityName } from "./ReportEntityName";
import { Link } from "react-router-dom";
import { Completion, ProjectStatus } from "./ReportIndicators";
import { EVENT_STATUSES } from "@/features/events/utils/eventLabels";
import { LEAD_STATUSES, leadStatusStyle } from "@/features/leads/utils/leadFormatters";
import { PAYMENT_STATUSES } from "@/features/invoices/utils/invoiceLabels";
import { formatMoney } from "@/features/invoices/utils/money";
import { hours, reportDate, reportDateTime } from "../utils/reportFormatting";
import { leadSources } from "../utils/reportLabels";

const col = (key, label, render, sort) => ({ key, label, render, sort });
const refName = (x) => x?.name || "—";
const stackedDateTime = (value) => <span className="inline-block whitespace-pre-line tabular-nums">{reportDateTime(value).replace(" ", "\n")}</span>;
const action = (label, callback) => (
  <button
    type="button"
    className="max-w-full rounded text-left font-semibold text-ink underline underline-offset-4 [overflow-wrap:anywhere]"
    onClick={callback}
  >
    {label}
  </button>
);
const sourceLink = (has, permission, to, label) =>
  has(permission) ? (
    <Link className="font-semibold underline underline-offset-4" to={to}>
      {label}
    </Link>
  ) : (
    "Назву не надано"
  );
export function entryColumns(change) {
  return [
    col("work_date", "Дата", (x) => reportDate(x.work_date), "date"),
    col("user", "Співробітник", (x) => refName(x.user), "user_name"),
    col("client", "Клієнт", (x) => refName(x.client)),
    col("project", "Проєкт", (x) => refName(x.project), "project_name"),
    col("task", "Завдання", (x) =>
      x.task ? action(x.task.title, () => change({ task_id: x.task.id })) : "—",
    ),
    col("activity", "Активність", (x) =>
      x.activity
        ? action(x.activity.description || "Переглянути активність", () =>
            change({ activity_id: x.activity.id }),
          )
        : "—",
    ),
    col("description", "Опис роботи", (x) => (
      <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">
        {x.description || "—"}
      </p>
    )),
    col(
      "started_at",
      "Початок",
      (x) => stackedDateTime(x.started_at),
      "started_at",
    ),
    col("ended_at", "Завершення", (x) => stackedDateTime(x.ended_at)),
    col(
      "duration_hours",
      "Тривалість, год",
      (x) => hours(x.duration_hours),
      "duration_seconds",
    ),
  ];
}
export function employeeColumns(open) {
  return [
    col(
      "user_name",
      "Співробітник",
      (x) => action(x.user_name, () => open(x.user_id)),
      "user_name",
    ),
    col(
      "actual_hours",
      "Відпрацьовано",
      (x) => hours(x.time.actual_hours),
      "actual_seconds",
    ),
    col("target_hours", "План за поточною ціллю", (x) =>
      x.time.target_hours == null
        ? "План не визначено"
        : hours(x.time.target_hours),
    ),
    col(
      "completion_percent",
      "Виконання плану",
      (x) => <Completion value={x.time.completion_percent} />,
      "completion_percent",
    ),
    col(
      "completed",
      "Завершено за період",
      (x) => x.tasks.completed_count ?? "Немає даних",
    ),
    col(
      "in_progress",
      "Зараз у роботі",
      (x) => x.tasks.in_progress_count ?? "Немає даних",
    ),
    col(
      "overdue",
      "Зараз прострочено",
      (x) => x.tasks.overdue_count ?? "Немає даних",
    ),
  ];
}
export function projectColumns(open) {
  return [
    col(
      "project_name",
      "Проєкт",
      (x) => action(x.project_name, () => open(x.project_id)),
      "project_name",
    ),
    col("client", "Клієнт", (x) => refName(x.client)),
    col("manager", "Керівник", (x) => refName(x.manager)),
    col(
      "status",
      "Статус",
      (x) => <ProjectStatus value={x.status} />,
      "status",
    ),
    col(
      "hours",
      "Відпрацьовано годин",
      (x) => hours(x.time.total_hours),
      "total_seconds",
    ),
    col("employees_count", "Співробітників"),
    col("tasks", "Завдань", (x) => x.tasks.total_count ?? "Немає даних"),
    col(
      "completed",
      "Завершених завдань",
      (x) => x.tasks.completed_count ?? "Немає даних",
    ),
    col(
      "events",
      "Проведених подій",
      (x) => x.events.completed_count ?? "Немає даних",
    ),
  ];
}
export function eventColumns(has) {
  return [
    col("starts_at", "Дата", (x) => reportDateTime(x.starts_at)),
    col("title", "Назва події", (x) =>
      has("events.view") || has("events.view_all") ? (
        <Link className="font-semibold underline" to={`/events/${x.event_id}`}>
          {x.title}
        </Link>
      ) : (
        x.title
      ),
    ),
    col("event_type_name", "Тип"),
    col("project_id", "Проєкт", (x) => <ReportEntityName type="projects" id={x.project_id || x.project?.id} name={x.project_name || x.project?.name} />),
    col("responsible_user_id", "Відповідальний", (x) => <ReportEntityName type="users" id={x.responsible_user_id || x.responsible_user?.id} name={x.responsible_user_name || x.responsible_user?.full_name || [x.responsible_user?.last_name, x.responsible_user?.first_name, x.responsible_user?.middle_name].filter(Boolean).join(" ") || x.responsible_user?.name} />),
    col(
      "status",
      "Статус",
      (x) => EVENT_STATUSES[x.status] || "Статус не надано",
    ),
    col("reschedule_count", "Кількість переносів"),
  ];
}
export function leadColumns(has, stages = {}, responsibleNames = {}) {
  return [
    col("created_at", "Дата звернення", (x) =>
      has("leads.view") ? (
        <Link className="underline" to={`/leads/${x.lead_id}`}>
          {reportDateTime(x.created_at)}
        </Link>
      ) : (
        reportDateTime(x.created_at)
      ),
    ),
    col(
      "source",
      "Джерело",
      (x) => leadSources[x.source] || "Джерело не надано",
    ),
    col("stage", "Стадія", (x) => stages[x.stage] || "Назву стадії не надано"),
    col(
      "status_group",
      "Група статусу",
      (x) => <span className={`inline-block whitespace-nowrap rounded-full px-2 py-1 text-xs font-semibold ${leadStatusStyle(x.status_group)}`}>{LEAD_STATUSES[x.status_group] || "Статус не надано"}</span>,
    ),
    col("responsible_user_id", "Відповідальний", (x) => {
      if (!x.responsible_user_id) return "—";
      const name = responsibleNames[x.responsible_user_id] || "Ім’я не надано";
      return has("users.view") ? <Link className="font-semibold underline underline-offset-4" to={`/users/${x.responsible_user_id}`}>{name}</Link> : name;
    }),
    col("converted_to_client", "Результат конвертації", (x) =>
      x.converted_to_client ? "Перетворено на клієнта" : "Не перетворено",
    ),
  ];
}
export function financeColumns(has) {
  return [
    col("invoice_number", "Номер рахунку"),
    col("invoice_date", "Дата рахунку", (x) => reportDate(x.invoice_date)),
    col("client_id", "Клієнт", (x) =>
      sourceLink(
        has,
        "clients.view",
        `/clients/${x.client_id}`,
        "Відкрити клієнта",
      ),
    ),
    col("project_id", "Проєкт", (x) =>
      sourceLink(
        has,
        "projects.view",
        `/projects/${x.project_id}`,
        "Відкрити проєкт",
      ),
    ),
    col("amount", "Сума", (x) => formatMoney(x.amount, x.currency)),
    col("currency", "Валюта"),
    col(
      "payment_status",
      "Статус оплати",
      (x) => PAYMENT_STATUSES[x.payment_status] || "Статус не надано",
    ),
    col("paid_amount", "Сплачено", (x) =>
      x.paid_amount == null
        ? "Немає підтверджених даних"
        : formatMoney(x.paid_amount, x.currency),
    ),
    col("outstanding_amount", "Залишок", (x) =>
      x.outstanding_amount == null
        ? "Немає підтверджених даних"
        : formatMoney(x.outstanding_amount, x.currency),
    ),
  ];
}
