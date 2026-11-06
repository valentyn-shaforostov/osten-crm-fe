import { useAuth } from "@/features/auth/hooks/useAuth";
import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { useTaskDashboard } from "@/features/tasks/hooks/useTasks";
import { TASK_PRIORITIES, TASK_STATUSES, priorityStyle } from "@/features/tasks/utils/taskLabels";
import { useEventDashboard } from "@/features/events/hooks/useEvents";
import { EVENT_STATUSES, eventDateTime } from "@/features/events/utils/eventLabels";

export function DashboardPage() {
  const { user, hasPermission } = useAuth();
  const fullName = [user?.first_name, user?.last_name].filter(Boolean).join(" ") || user?.email;
  const now = new Date(); const from = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString(); const to = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).toISOString(); const canViewTasks = hasPermission("tasks.view") || hasPermission("tasks.view_all");
  const tasks = useTaskDashboard({ from, to, page: 1, page_size: 20 }, { enabled: canViewTasks });
  const canViewEvents = hasPermission("events.view") || hasPermission("events.view_all");
  const events = useEventDashboard({ page: 1, page_size: 10 }, { enabled: canViewEvents });

  return (
    <section className="space-y-8">
      <div>
        <div className="flex items-center gap-2.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-copy-muted">
          <span className="h-px w-6 bg-lime-dark" />
          Особистий кабінет
        </div>
        <h1 className="mt-2 text-[28px] font-bold leading-tight tracking-[-0.035em] text-ink sm:text-[34px]">
          Вітаємо, {fullName}
        </h1>
        <p className="mt-2 text-sm text-copy-muted">{user?.email}</p>
      </div>
      {canViewTasks && <Card className="p-5"><div className="flex items-center justify-between"><h2 className="text-xl font-bold">Завдання на сьогодні</h2><Link className="text-sm font-semibold underline" to="/tasks?view=mine">Усі завдання</Link></div><div className="mt-4 space-y-2">{tasks.isPending ? <p className="text-sm text-copy-muted">Завантажуємо…</p> : !tasks.data?.today?.items.length ? <p className="text-sm text-copy-muted">На сьогодні завдань немає</p> : tasks.data.today.items.map((task) => <Link key={task.id} to={`/tasks/${task.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-outline p-3 hover:bg-canvas-soft"><div><b>{task.title}</b><p className="text-xs text-copy-muted">{task.project?.name || "Без проєкту"} · {TASK_STATUSES[task.status]}</p></div><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${priorityStyle(task.priority)}`}>{TASK_PRIORITIES[task.priority]}</span></Link>)}</div>{tasks.data?.overdue?.items?.length > 0 && <div className="mt-5 border-t border-outline pt-4"><h3 className="mb-2 text-sm font-bold text-danger">Прострочені</h3>{tasks.data.overdue.items.map((task) => <Link key={task.id} to={`/tasks/${task.id}`} className="block rounded-lg px-3 py-2 text-sm font-semibold hover:bg-canvas-soft">{task.title}</Link>)}</div>}</Card>}
      {canViewEvents && <Card className="p-5"><div className="flex items-center justify-between"><h2 className="text-xl font-bold">Події на сьогодні</h2><Link className="text-sm font-semibold underline" to="/events?view=mine">Усі події</Link></div><div className="mt-4 space-y-2">{events.isPending ? <p className="text-sm text-copy-muted">Завантажуємо…</p> : !events.data?.items.length ? <p className="text-sm text-copy-muted">На сьогодні подій немає</p> : events.data.items.map((event) => <Link key={event.id} to={`/events/${event.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-outline p-3 hover:bg-canvas-soft"><div><b>{event.title}</b><p className="text-xs text-copy-muted">{event.event_type?.name || event.type?.name} · {event.project?.name || "Без проєкту"}</p></div><div className="text-right"><b className="text-sm">{eventDateTime(event.starts_at)}</b><p className="text-xs text-copy-muted">{EVENT_STATUSES[event.status] || event.status}</p></div></Link>)}</div></Card>}
    </section>
  );
}
