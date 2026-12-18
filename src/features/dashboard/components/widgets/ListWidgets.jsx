import { dateLabel } from "@/features/work/fields";
import { CalendarDays, Gavel } from "lucide-react";
import { Link } from "react-router-dom";
import { DashboardWidgetCard, Empty, formatDateTime, itemsOf, projectOf, titleOf } from "@/features/dashboard/components/DashboardWidgetCard";
import { TASK_PRIORITIES, TASK_STATUSES } from "@/features/tasks/utils/taskLabels";
import { EVENT_STATUSES } from "@/features/events/utils/eventLabels";

function Rows({ items, route, empty, meta, icon: Icon }) {
  if (!items.length) return <Empty>{empty}</Empty>;
  return <div className="space-y-2">{items.slice(0, 8).map((item, index) => <Link key={item.id || index} to={`${route}/${item.id}`} className="flex min-w-0 items-start gap-3 rounded-xl border border-outline p-3 transition hover:bg-canvas-soft">
    {Icon && <Icon className="mt-0.5 size-4 shrink-0 text-lime-dark" />}<div className="min-w-0 flex-1"><b className="block truncate text-sm">{item.number ? `${item.number} · ` : ""}{titleOf(item)}</b><p className="mt-1 text-xs text-copy-muted">{meta(item)}</p></div>
  </Link>)}</div>;
}
const taskMeta = x => [projectOf(x), x.due_at || x.deadline ? formatDateTime(x.due_at || x.deadline) : dateLabel(x.end_date), TASK_PRIORITIES[x.priority] || x.priority_name || x.priority, TASK_STATUSES[x.status] || x.status_name || x.status].filter(Boolean).join(" · ");
export const MyTasksTodayWidget = ({ definition, query }) => <DashboardWidgetCard title={definition.title || "Мої завдання на сьогодні"} query={query}>{data => <><Rows items={itemsOf(data, "tasks")} route="/tasks" empty="На сьогодні завдань немає" meta={taskMeta} /><Link className="mt-4 inline-block text-sm font-semibold underline" to="/tasks?view=mine">Усі завдання</Link></>}</DashboardWidgetCard>;
export const MyOverdueTasksWidget = ({ definition, query }) => <DashboardWidgetCard title={definition.title || "Прострочені завдання"} query={query}>{data => <><p className="mb-3 text-3xl font-extrabold">{data?.count ?? data?.total ?? itemsOf(data, "tasks").length}</p><Rows items={itemsOf(data, "tasks")} route="/tasks" empty="Прострочених завдань немає" meta={taskMeta} /></>}</DashboardWidgetCard>;
export const MyEventsTodayWidget = ({ definition, query }) => <DashboardWidgetCard title={definition.title || "Мої події на сьогодні"} query={query}>{data => <Rows items={itemsOf(data, "events")} route="/events" empty="На сьогодні подій немає" icon={CalendarDays} meta={x => [x.event_type?.name || x.event_type_name || x.type?.name || "Подія", formatDateTime(x.starts_at || x.start_at, true), projectOf(x), EVENT_STATUSES[x.status] || x.status_name || x.status].filter(Boolean).join(" · ")} />}</DashboardWidgetCard>;
export const UpcomingHearingsWidget = ({ definition, query }) => <DashboardWidgetCard title={definition.title || "Найближчі судові засідання"} query={query}>{data => <Rows items={itemsOf(data, "hearings", "events")} route="/events" empty="Найближчих засідань немає" icon={Gavel} meta={x => [formatDateTime(x.starts_at || x.start_at), projectOf(x), x.responsible?.name || x.responsible_name || x.assignee_name, x.location].filter(Boolean).join(" · ")} />}</DashboardWidgetCard>;
export const MyActiveProjectsWidget = ({ definition, query }) => <DashboardWidgetCard title={definition.title || "Мої активні проєкти"} query={query}>{data => <Rows items={itemsOf(data, "projects")} route="/projects" empty="Активних проєктів немає" meta={x => [x.client?.name || x.client_name, x.practice?.name || x.practice_name, x.stage?.name || x.stage_name, x.status_name || x.status].filter(Boolean).join(" · ")} />}</DashboardWidgetCard>;
