import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Briefcase, Clock3, UserRound } from "lucide-react";
import { useLocation } from "react-router-dom";
import { KanbanBoard, KanbanNotice } from "@/components/kanban/KanbanBoard";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { PriorityBadge } from "@/components/ui/status-badge";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { calendarKeys } from "@/features/calendar/hooks/useCalendar";
import { changeTaskStatus, getTasks } from "@/features/tasks/api/tasks.api";
import { taskKeys } from "@/features/tasks/hooks/useTasks";
import { dateLabel, employeeLabel } from "@/features/work/fields";
import { TASK_PRIORITIES, TASK_STATUS_OPTIONS } from "@/features/tasks/utils/taskLabels";
import { errorMessage, formatDate } from "@/lib/api-data";

const transitions = {
  new: ["in_progress", "waiting", "completed", "canceled"],
  in_progress: ["in_review", "waiting", "completed", "canceled"],
  in_review: ["in_progress", "completed", "canceled"],
  waiting: ["in_progress", "completed", "canceled"],
  completed: ["new", "in_progress"],
  canceled: ["new", "in_progress"],
};

export function TasksKanban({ filters }) {
  const { user, hasPermission } = useAuth();
  const location = useLocation();
  const client = useQueryClient();
  const [notice, setNotice] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const locked = useRef(false);
  const columns = TASK_STATUS_OPTIONS
    .map(({ value, label }) => ({ id: value, label, filteredOut: Boolean(filters.status && filters.status !== value), filters: { ...filters, status: value, page: 1 } }));
  const canMove = (task, column) => Boolean(
    hasPermission("tasks.change_status") && !task.is_archived && !task.archived_at
    && (hasPermission("tasks.assign") || Boolean(user?.id && [task.assignee_id, task.assigner_id].includes(user.id)))
    && transitions[task.status]?.includes(column.id),
  );
  const refresh = (id) => Promise.all([
    taskKeys.lists(), taskKeys.detail(id), taskKeys.historyRoot(id), taskKeys.dashboards(),
    ["tasks", "calendar"], calendarKeys.all, ["dashboard", "widget"], ["reports"],
  ].map((queryKey) => client.invalidateQueries({ queryKey })));
  const mutation = useMutation({ mutationFn: ({ id, status }) => changeTaskStatus(id, status) });
  const save = async (task, column) => {
    if (locked.current || !canMove(task, column)) return;
    locked.current = true;
    setBusyId(task.id);
    setConfirmation(null);
    setNotice(null);
    try {
      await mutation.mutateAsync({ id: task.id, status: column.id });
      await refresh(task.id);
      setNotice({ text: `Переміщено до «${column.label}»` });
    } catch (error) {
      await refresh(task.id);
      setNotice({ kind: "error", text: error.status === 409 && /timer|таймер/i.test(error.message || "")
        ? "Перед завершенням завдання необхідно зупинити активні таймери."
        : errorMessage(error) });
    } finally {
      locked.current = false;
      setBusyId(null);
    }
  };
  const move = (task, column) => {
    if (locked.current || confirmation || !canMove(task, column)) return;
    if (column.id === "completed" && task.checklist_total > task.checklist_completed) {
      setConfirmation({ task, column });
    } else {
      save(task, column);
    }
  };

  return <>
    <KanbanNotice notice={notice} clear={setNotice} />
    <KanbanBoard label="Канбан завдань" columns={columns} listKey={taskKeys.lists()} loadPage={getTasks}
      canMove={canMove} onMove={move} busyId={busyId || confirmation?.task.id}
      cardLink={(task) => ({ to: `/tasks/${task.id}`, state: { from: location.pathname + location.search }, "aria-label": task.title || task.name })}
      renderCard={(task) => <TaskKanbanCard task={task} />} />
    <ConfirmDialog open={Boolean(confirmation)} title="Завершити завдання?"
      description="У завданні залишилися невиконані пункти чек-листа. Ви впевнені, що хочете завершити завдання?"
      confirmLabel="Завершити" onClose={() => setConfirmation(null)}
      onConfirm={() => save(confirmation.task, confirmation.column)} />
  </>;
}

function TaskKanbanCard({ task }) {
  return (
    <div className="space-y-2.5">
      <p className="break-words text-sm font-semibold leading-snug text-ink">{task.title || task.name}</p>
      <div className="space-y-1.5 text-xs leading-relaxed text-copy-muted">
        <p className="flex items-start gap-2">
          <Briefcase className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          <span className="min-w-0 break-words">{task.project?.name || task.project_name || "Без проєкту"}</span>
        </p>
        <p className={task.is_overdue ? "flex items-start gap-2 font-semibold text-danger" : "flex items-start gap-2"}>
          <Clock3 className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          <span>{task.is_overdue ? "Прострочено · " : ""}{task.due_at ? formatDate(task.due_at) : task.end_date ? dateLabel(task.end_date) : "Без кінцевого строку"}</span>
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-outline pt-2.5">
        <p className="flex min-w-0 items-start gap-1.5 text-xs font-medium leading-relaxed text-ink">
          <UserRound className="mt-0.5 size-3.5 shrink-0 text-copy-muted" aria-hidden="true" />
          <span className="min-w-0 break-words">{employeeLabel(task.assignee, task.assignee_id)}</span>
        </p>
        <PriorityBadge priority={task.priority}>{TASK_PRIORITIES[task.priority]}</PriorityBadge>
      </div>
    </div>
  );
}
