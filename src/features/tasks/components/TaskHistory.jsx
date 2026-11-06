import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useTaskHistory } from "@/features/tasks/hooks/useTasks";
import { formatDuration, personName, TASK_PRIORITIES, TASK_STATUSES } from "@/features/tasks/utils/taskLabels";
import { useUsers } from "@/features/users/hooks/useUsers";

const ACTIONS = {
  "task.created": "створив завдання", "task.updated": "оновив завдання", "task.status_changed": "змінив статус",
  "task.project_changed": "змінив проєкт", "task.assignee_changed": "змінив виконавця", "task.assigner_changed": "змінив постановника",
  "task.due_date_changed": "змінив кінцевий строк", "task.priority_changed": "змінив пріоритет", "task.planned_time_changed": "змінив плановий час",
  "task.checklist_item_created": "додав пункт чек-листа", "task.checklist_item_updated": "оновив пункт чек-листа",
  "task.checklist_item_completed": "виконав пункт чек-листа", "task.checklist_item_reopened": "повернув пункт чек-листа до виконання", "task.checklist_item_deleted": "видалив пункт чек-листа",
  "task.comment_created": "додав коментар", "task.comment_updated": "відредагував коментар", "task.comment_deleted": "видалив коментар",
  "task.time_added": "додав облік часу", "task.time_updated": "оновив запис часу", "task.time_deleted": "видалив запис часу",
  "task.archived": "архівував завдання", "task.restored": "відновив завдання",
};
const FIELDS = { title: "Назва", description: "Опис", project_id: "Проєкт", assignee_id: "Виконавець", assigner_id: "Постановник", status: "Статус", priority: "Пріоритет", due_at: "Кінцевий строк", planned_minutes: "Плановий час" };

function valueLabel(field, value, users) {
  if (value == null) return "не вказано";
  if (field === "status") return TASK_STATUSES[value] || value;
  if (field === "priority") return TASK_PRIORITIES[value] || value;
  if (field === "planned_minutes") return formatDuration(value);
  if (field === "due_at") { const date = new Date(value); return Number.isNaN(date.getTime()) ? String(value) : new Intl.DateTimeFormat("uk-UA", { dateStyle: "short", timeStyle: "short" }).format(date); }
  if (field === "assignee_id" || field === "assigner_id") return personName(users.find((user) => String(user.id) === String(value)));
  if (typeof value === "object") return value.changed ? "змінено" : "—";
  return String(value);
}

function changeRows(item, users) {
  const changes = item.changes || {}; const source = changes.changes && typeof changes.changes === "object" ? changes.changes : changes;
  return Object.entries(source).filter(([field, change]) => FIELDS[field] && change && typeof change === "object" && ("old" in change || "new" in change || change.changed)).map(([field, change]) => ({ field, label: FIELDS[field], oldValue: change.changed ? null : valueLabel(field, change.old, users), newValue: valueLabel(field, change.new ?? change, users) }));
}

export function TaskHistory({ taskId }) {
  const [page, setPage] = useState(1); const query = useTaskHistory(taskId, { page, page_size: 10, sort_by: "created_at", sort_order: "desc" }); const users = useUsers({ page: 1, page_size: 100 }).data?.items || []; const items = [...(query.data?.items || [])].sort((left, right) => new Date(right.created_at || 0) - new Date(left.created_at || 0)); const totalPages = Math.max(1, Math.ceil((query.data?.total || 0) / 10));
  if (query.isPending) return <p className="text-sm text-copy-muted">Завантажуємо історію…</p>;
  if (query.isError) return <p className="text-sm text-danger">Не вдалося завантажити історію</p>;
  if (!items.length) return <p className="text-sm text-copy-muted">Історія ще порожня</p>;
  return <><ol className="space-y-5">{items.map((item) => { const date = new Date(item.created_at); const actor = users.find((entry) => String(entry.id) === String(item.actor_id)); const rows = changeRows(item, users); return <li key={item.id} className="relative border-l-2 border-lime-dark pl-5"><b className="block text-sm">{new Intl.DateTimeFormat("uk-UA", { dateStyle: "short", timeStyle: "short" }).format(date)}</b><p className="mt-1 text-sm"><strong>{item.actor_id ? personName(actor) : "Система"}</strong> {ACTIONS[item.action] || item.action}</p>{rows.length > 0 && <dl className="mt-2 space-y-1 rounded-lg bg-canvas-soft px-3 py-2 text-xs">{rows.map((row) => <div key={row.field} className="flex flex-wrap gap-1"><dt className="font-semibold">{row.label}:</dt><dd>{row.oldValue ? <>{row.oldValue} → </> : null}{row.newValue}</dd></div>)}</dl>}</li>; })}</ol>{(query.data?.total || 0) > 10 && <div className="mt-5 flex items-center justify-end gap-3 border-t border-outline pt-4"><Button size="sm" variant="outline" disabled={page <= 1 || query.isFetching} onClick={() => setPage((value) => value - 1)}>Назад</Button><span className="text-xs text-copy-muted">{page} / {totalPages}</span><Button size="sm" variant="outline" disabled={page >= totalPages || query.isFetching} onClick={() => setPage((value) => value + 1)}>Далі</Button></div>}</>;
}
