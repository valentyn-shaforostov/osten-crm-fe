import { dateLabel, employeeLabel, plannedLabel } from "@/features/work/fields";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CalendarClock, CalendarDays, Check, ChevronLeft, ChevronRight, CircleAlert, Filter, ListTodo, MessageCircle, Pencil, Phone, Plus, Scale, Users, X } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CalendarAgenda } from "@/features/calendar/components/CalendarAgenda";
import { useCompactLayout } from "@/components/hooks/use-compact-layout";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { calendarKeys, useCalendar } from "@/features/calendar/hooks/useCalendar";
import { addDays, crmDateTimePayload, itemTime, localDateTime, movePeriod, parseDateKey, periodLabel, rangeDays, startOfWeek, todayKey, visibleRange, zonedDateKey, zonedTime } from "@/features/calendar/utils/calendarDates";
import { mapCalendarItems } from "@/features/calendar/utils/calendarMapper";
import { EventForm } from "@/features/events/components/EventForm";
import { EventRescheduleDialog } from "@/features/events/components/EventRescheduleDialog";
import { useEvent, useEventMutations, useEventTypes, eventKeys } from "@/features/events/hooks/useEvents";
import { EVENT_STATUSES, eventDateTime, toLocalDateTime } from "@/features/events/utils/eventLabels";
import { useProjects } from "@/features/projects/hooks/useProjects";
import { taskKeys } from "@/features/tasks/hooks/useTasks";
import { TASK_PRIORITIES, TASK_STATUS_OPTIONS, personName } from "@/features/tasks/utils/taskLabels";
import { updateTask } from "@/features/tasks/api/tasks.api";
import { useUser, useUsers } from "@/features/users/hooks/useUsers";
import { errorMessage } from "@/lib/api-data";
import { cn } from "@/lib/utils";

const VIEWS = [{ value: "day", label: "День" }, { value: "week", label: "Тиждень" }, { value: "month", label: "Місяць" }];
const HOURS = Array.from({ length: 24 }, (_, index) => index);
const WEEKDAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];

function ids(value) { return (value || "").split(",").filter(Boolean); }
function recordUser(item) { return item.assignee || item.responsible_user || item.user || null; }
function recordProject(item) { return item.project || null; }
function statusLabel(item) { return item.entity_type === "task" ? TASK_STATUS_OPTIONS.find((v) => v.value === item.status)?.label : EVENT_STATUSES[item.status]; }
function eventIcon(item) {
  if (item.entity_type === "task") return <ListTodo className="size-3 shrink-0" />;
  const name = String(item.event_type?.name || item.event_type_name || "").toLowerCase();
  if (/суд/.test(name)) return <Scale className="size-3 shrink-0" />;
  if (/дзв|телеф/.test(name)) return <Phone className="size-3 shrink-0" />;
  if (/консульт/.test(name)) return <MessageCircle className="size-3 shrink-0" />;
  return <Users className="size-3 shrink-0" />;
}

function MultiFilter({ label, items, value, onChange, format = (item) => item.name }) {
  const [open, setOpen] = useState(false); const selected = new Set(value);
  return <div className="relative"><button type="button" className="flex h-10 min-w-38 items-center justify-between gap-2 rounded-xl border border-outline bg-surface px-3 text-xs font-semibold" aria-expanded={open} onClick={() => setOpen(!open)}><span className="truncate">{label}{value.length ? ` · ${value.length}` : ""}</span><Filter className="size-3.5 text-copy-muted" /></button>{open && <div className="relative mt-1 max-h-56 w-full overflow-auto rounded-xl border border-outline bg-surface p-2 shadow-xl">{items.map((item) => { const id = String(item.id ?? item.value); const checked = selected.has(id); return <button type="button" key={id} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-xs hover:bg-canvas-soft" onClick={() => onChange(checked ? value.filter((v) => v !== id) : [...value, id])}><span className={cn("grid size-4 place-items-center rounded border", checked && "border-ink bg-ink text-white")}>{checked && <Check className="size-3" />}</span><span>{format(item)}</span></button>; })}{!items.length && <p className="p-2 text-xs text-copy-muted">Немає доступних значень</p>}{value.length > 0 && <button type="button" className="mt-1 w-full border-t border-outline p-2 text-xs font-semibold text-copy-muted" onClick={() => onChange([])}>Очистити</button>}</div>}</div>;
}

function CalendarFiltersPanel({ open, onClose, users, currentUserId, selectedUsers, onUsersChange, projects, selectedProjects, onProjectsChange, eventTypes, selectedEventTypes, onEventTypesChange, eventStatuses, onEventStatusesChange, taskStatuses, onTaskStatusesChange, canTasks, canEvents, onReset }) {
  if (!open) return null;
  const selected = new Set(selectedUsers);
  const toggleUser = (id) => onUsersChange(selected.has(id) ? selectedUsers.filter((value) => value !== id) : [...selectedUsers, id]);
  return <Modal open title="Фільтри календаря" onClose={onClose}><div className="space-y-6"><section><div className="mb-3 flex items-center justify-between gap-3"><h3 className="text-sm font-bold">Співробітники</h3><button type="button" className="text-xs font-bold text-lime-dark" onClick={() => onUsersChange([String(currentUserId)])}>Мій календар</button></div><div className="max-h-[13.25rem] overflow-y-auto rounded-xl border border-outline p-1.5">{users.map((person) => { const id = String(person.id); const checked = selected.has(id); return <label key={id} className="flex min-h-10 cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 text-sm hover:bg-canvas-soft"><input type="checkbox" className="size-4 accent-[var(--color-lime-dark)]" checked={checked} onChange={() => toggleUser(id)} /><span className="min-w-0 truncate font-semibold">{personName(person)}</span></label>; })}{!users.length && <p className="p-3 text-xs text-copy-muted">Немає доступних співробітників</p>}</div></section><section className="space-y-3"><h3 className="text-sm font-bold">Інші параметри</h3><div className="grid gap-2"><MultiFilter label="Проєкти" items={projects} value={selectedProjects} onChange={onProjectsChange} />{canEvents && <MultiFilter label="Типи подій" items={eventTypes} value={selectedEventTypes} onChange={onEventTypesChange} />}{canTasks && <MultiFilter label="Статуси завдань" items={TASK_STATUS_OPTIONS.map(({ value, label }) => ({ value, name: label }))} value={taskStatuses} onChange={onTaskStatusesChange} />}{canEvents && <MultiFilter label="Статуси подій" items={Object.entries(EVENT_STATUSES).map(([value, label]) => ({ value, name: label }))} value={eventStatuses} onChange={onEventStatusesChange} />}</div></section></div><footer className="flex gap-2 border-t border-outline p-4"><Button variant="outline" className="flex-1" onClick={onReset}>Скинути</Button><Button className="flex-1" onClick={onClose}>Готово</Button></footer></Modal>;
}

function CalendarItem({ item, compact, onOpen, draggable, onCalendarMove }) {
  const icon = eventIcon(item); const user = recordUser(item); const time = item.time || itemTime(item); const pointer = useRef(null); const wasDragged = useRef(false); const [dragPreview, setDragPreview] = useState(null);
  const clearTarget = () => { const target = pointer.current?.target; if (target) target.classList.remove("ring-2", "ring-inset", "ring-lime-dark", "bg-lime-soft/60"); };
  const pointerDown = (event) => { if (!draggable || event.button !== 0) return; const rect = event.currentTarget.getBoundingClientRect(); pointer.current = { x: event.clientX, y: event.clientY, offsetX: event.clientX - rect.left, offsetY: event.clientY - rect.top, width: rect.width, height: rect.height, target: null }; event.currentTarget.setPointerCapture(event.pointerId); };
  const pointerMove = (event) => { if (!pointer.current) return; if (wasDragged.current || Math.hypot(event.clientX - pointer.current.x, event.clientY - pointer.current.y) > 6) { wasDragged.current = true; document.body.style.cursor = "none"; clearTarget(); const target = document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-calendar-date]"); pointer.current.target = target; target?.classList.add("ring-2", "ring-inset", "ring-lime-dark", "bg-lime-soft/60"); setDragPreview({ left: event.clientX - pointer.current.offsetX, top: event.clientY - pointer.current.offsetY, width: pointer.current.width, height: pointer.current.height }); } };
  const pointerUp = (event) => { if (!pointer.current) return; const moved = wasDragged.current; const slot = pointer.current.target || document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-calendar-date]"); clearTarget(); pointer.current = null; setDragPreview(null); document.body.style.cursor = ""; if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); if (moved) { event.preventDefault(); event.stopPropagation(); if (slot) onCalendarMove?.(item, slot.dataset.calendarDate, slot.dataset.calendarTime || ""); } window.setTimeout(() => { wasDragged.current = false; }, 150); };
  return <><button type="button" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onClick={(event) => { event.stopPropagation(); if (!wasDragged.current) onOpen(item); }} title={`${item.entity_type === "task" ? "Завдання" : "Подія"}: ${item.title} · ${statusLabel(item) || ""}`} className={cn("group flex w-full select-none items-center gap-1.5 overflow-hidden rounded-md border px-1.5 py-1 text-left text-[11px] leading-tight shadow-sm transition", item.entity_type === "task" ? "border-lime-dark/30 bg-lime-soft text-ink" : "border-slate-400 bg-slate-200 text-slate-900", item.is_overdue && "border-danger/50 bg-red-50", item.status === "completed" && "opacity-65", item.status === "canceled" && "opacity-55 line-through", draggable && "touch-none cursor-grab", dragPreview && "opacity-20", compact ? "py-0.5" : "h-full items-start")}>{icon}<span className="min-w-0 flex-1 truncate">{time && <b className="mr-1">{time}</b>}{item.title}</span>{!compact && user && <small className="shrink-0 truncate text-[9px] opacity-70">{personName(user)}</small>}</button>{dragPreview && <div className={cn("pointer-events-none fixed z-[100] flex items-start gap-1.5 overflow-hidden rounded-md border px-1.5 py-1 text-left text-[11px] leading-tight shadow-2xl", item.entity_type === "task" ? "border-lime-dark bg-lime-soft text-ink" : "border-slate-400 bg-slate-200 text-slate-900")} style={dragPreview}>{eventIcon(item)}<span className="min-w-0 flex-1 truncate">{time && <b className="mr-1">{time}</b>}{item.title}</span>{!compact && user && <small className="shrink-0 truncate text-[9px] opacity-70">{personName(user)}</small>}</div>}</>;
}

function MonthView({ date, items, onSlot, onOpen, onDropItem, onMoveItem, canDrag }) {
  const range = visibleRange("month", date); const days = rangeDays(range.from, range.to); const currentMonth = parseDateKey(date).getMonth();
  const grouped = Object.groupBy(items, (item) => item.dateKey);
  return <div className="overflow-x-auto"><div className="min-w-[720px]"><div className="grid grid-cols-7 border-b border-outline bg-canvas-soft">{WEEKDAYS.map((day) => <div key={day} className="p-2 text-center text-[10px] font-extrabold uppercase text-copy-muted">{day}</div>)}</div><div className="grid grid-cols-7">{days.map((key) => { const entries = grouped[key] || []; const day = parseDateKey(key); return <div key={key} data-calendar-date={key} className={cn("min-h-30 border-b border-r border-outline p-1.5", day.getMonth() !== currentMonth && "bg-canvas-soft/60 text-copy-faint", key === todayKey() && "bg-lime-soft/40")} onClick={() => onSlot(key)} onDragOver={(e) => e.preventDefault()} onDrop={(e) => onDropItem(e, key)}><div className={cn("mb-1 grid size-6 place-items-center rounded-full text-xs font-bold", key === todayKey() && "bg-ink text-white")}>{day.getDate()}</div><div className="space-y-1">{entries.slice(0, 3).map((item) => <CalendarItem key={item.calendar_id} item={item} compact onOpen={onOpen} draggable={canDrag(item)} onCalendarMove={onMoveItem} />)}{entries.length > 3 && <button className="px-1 text-[10px] font-bold text-copy-muted" onClick={(e) => { e.stopPropagation(); onOpen({ entity_type: "day", dateKey: key, items: entries }); }}>+ ще {entries.length - 3}</button>}</div></div>; })}</div></div></div>;
}

function minutes(value) { const [h, m] = (value || "00:00").split(":").map(Number); return h * 60 + m; }
function TimeView({ view, date, items, onSlot, onOpen, onDropItem, onMoveItem, canDrag }) {
  const days = view === "day" ? [date] : rangeDays(startOfWeek(date), addDays(startOfWeek(date), 6)); const grouped = Object.groupBy(items, (item) => item.dateKey); const scrollRef = useRef(null); const didInitialScroll = useRef(false); const [now, setNow] = useState(() => new Date());
  const currentTime = zonedTime(now); const currentMinutes = minutes(currentTime); const currentDate = todayKey();
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (didInitialScroll.current || !scrollRef.current) return;
    didInitialScroll.current = true;
    scrollRef.current.scrollTop = Math.max(0, currentMinutes / 60 * 56 - 140);
  }, [currentMinutes]);
  const allDay = days.map((key) => (grouped[key] || []).filter((item) => !item.time));
  return <div className="overflow-x-auto"><div className={cn("min-w-[760px]", view === "day" && "min-w-[520px]")}><div className="sticky top-0 z-10 grid border-b border-outline bg-surface" style={{ gridTemplateColumns: `64px repeat(${days.length}, minmax(0, 1fr))` }}><div /><>{days.map((key) => <div key={key} className={cn("border-l border-outline p-2 text-center", key === currentDate && "bg-lime-soft/50")}><b className="block text-xs capitalize">{new Intl.DateTimeFormat("uk-UA", { weekday: "short" }).format(parseDateKey(key))}</b><span className="text-xs text-copy-muted">{parseDateKey(key).getDate()}</span></div>)}</></div><div className="grid border-b border-outline bg-canvas-soft/70" style={{ gridTemplateColumns: `64px repeat(${days.length}, minmax(0, 1fr))` }}><div className="p-2 text-[9px] font-bold uppercase text-copy-faint">Увесь день</div>{days.map((key, index) => <div key={key} data-calendar-date={key} className="min-h-12 space-y-1 border-l border-outline p-1" onClick={() => onSlot(key)} onDragOver={(e) => e.preventDefault()} onDrop={(e) => onDropItem(e, key)}>{allDay[index].map((item) => <CalendarItem key={item.calendar_id} item={item} compact onOpen={onOpen} draggable={canDrag(item)} onCalendarMove={onMoveItem} />)}</div>)}</div><div ref={scrollRef} className="max-h-[65vh] overflow-y-auto"><div className="relative grid" style={{ height: 24 * 56, gridTemplateColumns: `64px repeat(${days.length}, minmax(0, 1fr))` }}><div>{HOURS.map((hour) => <div key={hour} className="h-14 border-b border-outline pr-2 pt-1 text-right text-[10px] text-copy-faint">{String(hour).padStart(2, "0")}:00</div>)}</div>{days.map((key) => <div key={key} className={cn("relative border-l border-outline", key === currentDate && "bg-lime-soft/20")}>{HOURS.map((hour) => <button type="button" key={hour} data-calendar-date={key} data-calendar-time={`${String(hour).padStart(2, "0")}:00`} aria-label={`Створити о ${hour}:00`} className="block h-14 w-full border-b border-outline hover:bg-lime-soft/30" onClick={() => onSlot(key, `${String(hour).padStart(2, "0")}:00`)} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.stopPropagation(); onDropItem(e, key, `${String(hour).padStart(2, "0")}:00`); }} />)}{key === currentDate && <div className="pointer-events-none absolute inset-x-0 z-[4] flex items-center" style={{ top: currentMinutes / 60 * 56 }} aria-label={`Поточний час ${currentTime}`}><span className="-ml-1.5 size-3 shrink-0 rounded-full bg-danger shadow-sm" /><span className="h-0.5 flex-1 bg-danger" /><span className="ml-1 rounded bg-danger px-1 py-0.5 text-[9px] font-bold leading-none text-white">{currentTime}</span></div>}{(grouped[key] || []).filter((item) => item.time).map((item, index) => { const start = minutes(item.time); const endTime = item.ends_at ? zonedTime(item.ends_at) : ""; const duration = item.entity_type === "event" && endTime ? Math.max(20, (zonedDateKey(item.ends_at) > key ? 1440 : minutes(endTime)) - start) : 20; const overlapping = (grouped[key] || []).filter((other) => other !== item && other.time && Math.abs(minutes(other.time) - start) < 60).length; return <div key={item.calendar_id} className="absolute z-[2] px-0.5" style={{ top: start / 60 * 56, left: `${Math.min(index % (overlapping + 1), 2) * 18}%`, right: "2px", height: item.entity_type === "event" ? Math.max(24, duration / 60 * 56) : 24 }}><CalendarItem item={item} onOpen={onOpen} draggable={canDrag(item)} onCalendarMove={onMoveItem} /></div>; })}</div>)}</div></div></div></div>;
}

function ItemDetails({ item, project, user, canEdit, canReschedule, onEdit, onReschedule, onTaskDeadline, onClose }) {
  if (!item) return null;
  if (item.entity_type === "day") return <Modal open title={`Записи на ${new Intl.DateTimeFormat("uk-UA", { day: "numeric", month: "long" }).format(parseDateKey(item.dateKey))}`} onClose={onClose}><div className="space-y-2">{item.items.map((entry) => <CalendarItem key={entry.calendar_id} item={entry} onOpen={() => {}} />)}</div></Modal>;
  const resolvedUser = recordUser(item) || user; const resolvedProject = recordProject(item) || project; const isTask = item.entity_type === "task";
  return <Modal open title={isTask ? "Завдання" : "Подія"} onClose={onClose}><div className="space-y-4"><div><h3 className="text-lg font-bold">{item.title}</h3>{item.number && <p className="text-xs text-copy-muted">№ {item.number}</p>}</div><dl className="grid grid-cols-[8rem_1fr] gap-2 text-sm"><dt className="text-copy-muted">Проєкт</dt><dd>{resolvedProject?.id ? <Link className="font-semibold underline decoration-outline underline-offset-2" to={`/projects/${resolvedProject.id}`}>{resolvedProject.name}</Link> : item.project_name || "Без проєкту"}</dd><dt className="text-copy-muted">Відповідальний</dt><dd>{item.user_name || employeeLabel(resolvedUser, item.user_id)}</dd><dt className="text-copy-muted">{isTask ? "Кінцевий строк" : "Дата і час"}</dt><dd>{isTask ? (item.due_at ? eventDateTime(item.due_at) : dateLabel(item.date)) : [item.starts_at, item.ends_at].filter(Boolean).map(eventDateTime).join(" – ")}</dd><dt className="text-copy-muted">Статус</dt><dd>{statusLabel(item) || item.status || "—"}</dd>{item.priority && <><dt className="text-copy-muted">Пріоритет</dt><dd>{TASK_PRIORITIES[item.priority]}</dd></>}{item.planned_minutes != null && <><dt className="text-copy-muted">Розрахунковий час</dt><dd>{plannedLabel(item.planned_minutes)}</dd></>}{!isTask && item.location && <><dt className="text-copy-muted">Місце</dt><dd>{item.location}</dd></>}</dl>{item.is_overdue && <p className="flex items-center gap-2 text-sm font-bold text-danger"><CircleAlert className="size-4" />Строк виконання минув</p>}<div className="flex flex-wrap justify-end gap-2">{isTask && onTaskDeadline && <Button variant="outline" onClick={onTaskDeadline}>Змінити кінцевий строк</Button>}{!isTask && canReschedule && <Button variant="outline" onClick={onReschedule}><CalendarClock className="size-4" />Перенести</Button>}{!isTask && canEdit && <Button variant="outline" onClick={onEdit}><Pencil className="size-4" />Редагувати</Button>}<Link className="inline-flex h-11 items-center rounded-lg bg-ink px-4 text-sm font-semibold text-white" to={`/${isTask ? "tasks" : "events"}/${item.id}`} state={{ calendarSearch: window.location.search }}>Відкрити {isTask ? "завдання" : "подію"}</Link></div></div></Modal>;
}

function CalendarToolbar({ compact, view, date, patch }) {
  const period = periodLabel(view, date);
  const today = <Button variant="outline" onClick={() => patch({ date: todayKey() })}>Сьогодні</Button>;
  const previous = <button type="button" className="grid size-10 shrink-0 place-items-center rounded-xl hover:bg-canvas-soft" aria-label="Попередній період" onClick={() => patch({ date: movePeriod(view, date, -1) })}><ChevronLeft className="size-5" /></button>;
  const next = <button type="button" className="grid size-10 shrink-0 place-items-center rounded-xl hover:bg-canvas-soft" aria-label="Наступний період" onClick={() => patch({ date: movePeriod(view, date, 1) })}><ChevronRight className="size-5" /></button>;
  const heading = <h2 className="section-title min-w-0 text-sm capitalize">{period}</h2>;
  const range = (
    <div className="flex rounded-xl bg-canvas-soft p-1" aria-label="Період календаря">
      {VIEWS.map((entry) => (
        <button key={entry.value} type="button" aria-pressed={view === entry.value}
          className={cn("flex-1 rounded-lg px-3 py-2 text-xs font-bold", view === entry.value && "bg-surface shadow-sm")}
          onClick={() => patch({ view: entry.value })}>
          {entry.label}
        </button>
      ))}
    </div>
  );

  return (
    <div className={cn("gap-2 border-b border-outline p-3", compact ? "grid sm:flex sm:flex-wrap sm:items-center" : "flex flex-wrap items-center justify-between")}>
      {compact ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">{heading}{today}</div>
          <div className="flex items-center gap-1">
            {previous}
            <Input aria-label="Дата календаря" type="date" value={date} onChange={(event) => {
              if (parseDateKey(event.target.value)) patch({ date: event.target.value });
            }} />
            {next}
          </div>
        </>
      ) : (
        <div className="flex min-w-0 flex-wrap items-center gap-1">{today}{previous}{next}{heading}</div>
      )}
      {range}
    </div>
  );
}

export function CalendarPage() {
  const compact = useCompactLayout();
  const { user, hasPermission } = useAuth(); const [url, setUrl] = useSearchParams(); const queryClient = useQueryClient();
  const view = ["day", "week", "month"].includes(url.get("view")) ? url.get("view") : "week"; const date = parseDateKey(url.get("date")) ? url.get("date") : todayKey();
  const canTasks = hasPermission("tasks.view") || hasPermission("tasks.view_all"); const canEvents = hasPermission("events.view") || hasPermission("events.view_all"); const canViewAll = hasPermission("tasks.view_all") || hasPermission("events.view_all");
  const selectedUsers = ids(url.get("users")); const selectedProjects = ids(url.get("projects")); const selectedEventTypes = ids(url.get("event_types")); const taskStatuses = ids(url.get("task_statuses")); const eventStatuses = ids(url.get("event_statuses"));
  const source = url.get("type") || (canTasks && canEvents ? "all" : canTasks ? "task" : "event"); const range = visibleRange(view, date);
  const params = { from: range.from, to: addDays(range.to, 1), user_ids: selectedUsers, project_ids: selectedProjects, types: source === "all" ? ["task", "event"] : [source], task_statuses: taskStatuses, event_statuses: eventStatuses, event_type_ids: selectedEventTypes };
  const calendar = useCalendar(params); const items = useMemo(() => mapCalendarItems(calendar.data || [], { from: range.from, to: range.to }), [calendar.data, range.from, range.to]);
  const usersQuery = useUsers({ page: 1, page_size: 100, is_active: true }, { enabled: canViewAll }); const projectsQuery = useProjects({ page: 1, page_size: 100, is_archived: false }); const typesQuery = useEventTypes();
  const [filtersOpen, setFiltersOpen] = useState(false); const [create, setCreate] = useState(null); const [selected, setSelected] = useState(null); const [editing, setEditing] = useState(null); const [notice, setNotice] = useState(null); const [reschedule, setReschedule] = useState(null); const [deadline, setDeadline] = useState(null);
  const eventMutations = useEventMutations(reschedule?.item?.id); const editMutations = useEventMutations(editing?.id); const editQuery = useEvent(editing?.id);
  const patch = (changes) => setUrl((current) => { const next = new URLSearchParams(current); Object.entries(changes).forEach(([key, value]) => { if (value == null || value === "" || (Array.isArray(value) && !value.length)) next.delete(key); else next.set(key, Array.isArray(value) ? value.join(",") : String(value)); }); if (!next.has("view")) next.set("view", view); if (!next.has("date")) next.set("date", date); return next; }, { replace: true });
  const invalidate = async () => Promise.all([queryClient.invalidateQueries({ queryKey: calendarKeys.all }), queryClient.invalidateQueries({ queryKey: taskKeys.lists() }), queryClient.invalidateQueries({ queryKey: eventKeys.lists() })]);
  const slot = (key, time = "") => { if (hasPermission("events.create")) setCreate({ type: "event", date: key, time }); };
  const availableUsers = canViewAll ? (usersQuery.data?.items || []) : user ? [user] : [];
  const selectedProject = selectedProjects.length === 1 ? (projectsQuery.data?.items || []).find((p) => String(p.id) === selectedProjects[0]) : null;
  const selectedProjectId = selected?.project_id || selected?.project?.id; const itemProject = selectedProjectId ? (projectsQuery.data?.items || []).find((project) => String(project.id) === String(selectedProjectId)) || selected?.project : null;
  const knownItemUser = availableUsers.find((person) => person.id === selected?.user_id);
  const eventDetails = useEvent(selected?.entity_type === "event" ? selected.id : undefined).data;
  const itemUser = useUser(knownItemUser ? undefined : selected?.user_id).data || knownItemUser;
  const editProjectId = editQuery.data?.project_id || editQuery.data?.project?.id || editing?.project_id || editing?.project?.id; const editProject = (projectsQuery.data?.items || []).find((project) => String(project.id) === String(editProjectId)) || editQuery.data?.project || editing?.project || itemProject;
  const createEvent = async (payload) => { try { await eventMutations.create.mutateAsync(payload); await invalidate(); setCreate(null); setNotice("Подію успішно створено"); } catch (e) { setNotice(errorMessage(e)); throw e; } };
  const updateEvent = async (payload) => { try { await editMutations.update.mutateAsync(payload); await invalidate(); setEditing(null); setSelected(null); setNotice("Подію успішно оновлено"); } catch (e) { setNotice(errorMessage(e)); throw e; } };
  const openManualReschedule = () => { if (!selected?.starts_at) return; const item = selected; setSelected(null); setReschedule({ item, starts: `${zonedDateKey(item.starts_at)}T${zonedTime(item.starts_at)}`, ends: item.ends_at ? `${zonedDateKey(item.ends_at)}T${zonedTime(item.ends_at)}` : "" }); };
  const canDrag = (item) => !item.continuation && (item.entity_type === "event" ? hasPermission("events.reschedule") : hasPermission("tasks.update"));
  const moveItem = (item, key, time = "") => { if (!item || !canDrag(item)) return; const nextTime = time || item.time || ""; if (item.entity_type === "event") { const oldStart = new Date(item.starts_at); const oldEnd = item.ends_at ? new Date(item.ends_at) : null; const duration = oldEnd ? oldEnd - oldStart : null; const starts = localDateTime(key, nextTime || "09:00"); const startInstant = crmDateTimePayload(starts); const end = duration && startInstant ? new Date(Date.parse(startInstant) + duration) : null; setReschedule({ item, starts, ends: end ? toLocalDateTime(end) : "" }); } else setDeadline({ item, due_at: localDateTime(key, nextTime) }); };
  const dropItem = (event, key, time = "") => { event.preventDefault(); event.stopPropagation(); const id = event.dataTransfer.getData("text/calendar-id") || event.dataTransfer.getData("text/plain"); moveItem(items.find((entry) => entry.calendar_id === id), key, time); };
  const confirmDeadline = async () => { try { await updateTask(deadline.item.id, { ...(deadline.due_at.includes("T") ? { due_at: crmDateTimePayload(deadline.due_at) } : { end_date: deadline.due_at, due_at: null }) }); await invalidate(); setDeadline(null); setNotice("Кінцевий строк оновлено"); } catch (e) { setNotice(errorMessage(e, "Не вдалося змінити строк")); } };
  const resetFilters = () => patch({ users: null, projects: null, event_types: null, task_statuses: null, event_statuses: null, type: null });
  return <section className="space-y-5"><header className="flex flex-wrap items-center justify-between gap-4"><div><h1 className="page-title">Календар</h1><p className="mt-1 text-sm text-copy-muted">Розклад завдань і подій</p></div><div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => setFiltersOpen(!filtersOpen)}><Filter className="size-4" />Фільтри</Button>{hasPermission("events.create") && <Button onClick={() => setCreate({ type: "event", date })}><Plus className="size-4" />Створити подію</Button>}</div></header>{notice && <div className={cn("flex items-center justify-between rounded-xl px-4 py-3 text-sm", /успішно|оновлено/.test(notice) ? "bg-lime-soft" : "bg-red-50 text-danger")}><span>{notice}</span><button onClick={() => setNotice(null)}><X className="size-4" /></button></div>}
    <Card className="overflow-visible">
      <CalendarToolbar compact={compact} view={view} date={date} patch={patch} />
      {canTasks && canEvents && <div className="flex gap-1 border-b border-outline p-2">{[["all", "Усе"], ["task", "Завдання"], ["event", "Події"]].map(([value, label]) => <button key={value} type="button" aria-pressed={source === value} className={cn("rounded-lg px-3 py-1.5 text-xs font-bold", source === value ? "bg-ink text-white" : "text-copy-muted")} onClick={() => patch({ type: value })}>{label}</button>)}</div>}
      {calendar.isPending ? <div className="grid min-h-96 place-items-center text-sm text-copy-muted">Завантажуємо календар…</div> : calendar.isError ? <div className="grid min-h-96 place-items-center p-8 text-center"><div><CircleAlert className="mx-auto mb-3 size-8 text-danger" /><p className="font-bold">Не вдалося завантажити календар</p><p className="mt-1 text-sm text-copy-muted">{errorMessage(calendar.error)}</p><Button className="mt-4" variant="outline" onClick={() => calendar.refetch()}>Спробувати ще раз</Button></div></div> : compact ? <CalendarAgenda items={items} date={date} onOpen={setSelected} onCreate={hasPermission("events.create") ? slot : undefined} /> : view === "month" ? <MonthView date={date} items={items} onSlot={slot} onOpen={setSelected} onDropItem={dropItem} onMoveItem={moveItem} canDrag={canDrag} /> : <TimeView view={view} date={date} items={items} onSlot={slot} onOpen={setSelected} onDropItem={dropItem} onMoveItem={moveItem} canDrag={canDrag} />}
      {!calendar.isPending && !calendar.isError && !items.length && <div className="border-t border-outline p-6 text-center text-sm text-copy-muted">{selectedProjects.length || selectedEventTypes.length || taskStatuses.length || eventStatuses.length ? "За обраними фільтрами записів не знайдено" : "На цей період немає запланованих завдань або подій"}</div>}
    </Card><div className="flex flex-wrap items-center gap-4 text-[11px] text-copy-muted"><span className="flex items-center gap-1"><ListTodo className="size-3.5 text-lime-dark" />Завдання / дедлайн</span><span className="flex items-center gap-1"><CalendarDays className="size-3.5" />Подія</span><span className="flex items-center gap-1"><CircleAlert className="size-3.5 text-danger" />Прострочене</span></div>
    <CalendarFiltersPanel open={filtersOpen} onClose={() => setFiltersOpen(false)} users={availableUsers} currentUserId={user?.id} selectedUsers={selectedUsers} onUsersChange={(value) => patch({ users: value })} projects={projectsQuery.data?.items || []} selectedProjects={selectedProjects} onProjectsChange={(value) => patch({ projects: value })} eventTypes={typesQuery.data?.items || []} selectedEventTypes={selectedEventTypes} onEventTypesChange={(value) => patch({ event_types: value })} eventStatuses={eventStatuses} onEventStatusesChange={(value) => patch({ event_statuses: value })} taskStatuses={taskStatuses} onTaskStatusesChange={(value) => patch({ task_statuses: value })} canTasks={canTasks} canEvents={canEvents} onReset={resetFilters} />
    <ItemDetails item={eventDetails && selected ? { ...selected, location: eventDetails.location, planned_minutes: eventDetails.planned_minutes } : selected} project={itemProject} user={itemUser} canEdit={hasPermission("events.update")} canReschedule={hasPermission("events.reschedule")} onTaskDeadline={compact && hasPermission("tasks.update") ? () => { setDeadline({ item: selected, due_at: localDateTime(selected.dateKey, selected.time) }); setSelected(null); } : undefined} onEdit={() => setEditing(selected)} onReschedule={openManualReschedule} onClose={() => setSelected(null)} />
    <Modal open={Boolean(editing)} title="Редагування події" onClose={() => setEditing(null)}>{editQuery.isPending ? <p className="py-10 text-center text-sm text-copy-muted">Завантажуємо подію…</p> : editQuery.isError ? <p className="py-8 text-center text-sm text-danger">{errorMessage(editQuery.error, "Не вдалося завантажити подію")}</p> : <EventForm event={editQuery.data} initialProject={editProject} onSubmit={updateEvent} onCancel={() => setEditing(null)} pending={editMutations.update.isPending} />}</Modal>
    <Modal open={create?.type === "event"} title="Створення події" onClose={() => setCreate(null)}><EventForm initialProject={selectedProject} initialStartsAt={create?.time ? localDateTime(create.date, create.time) : undefined} onSubmit={createEvent} onCancel={() => setCreate(null)} pending={eventMutations.create.isPending} /></Modal>
    {reschedule && <EventRescheduleDialog event={reschedule.item} open initialStartsAt={reschedule.starts} initialEndsAt={reschedule.ends} pending={eventMutations.reschedule.isPending} error={eventMutations.reschedule.error ? errorMessage(eventMutations.reschedule.error) : ""} onClose={() => setReschedule(null)} onSubmit={async (payload) => { await eventMutations.reschedule.mutateAsync(payload); await invalidate(); setReschedule(null); setNotice("Подію успішно перенесено"); }} />}
    <Modal open={Boolean(deadline)} title="Змінити кінцевий строк?" onClose={() => setDeadline(null)}><p className="text-sm text-copy-muted">Для завдання «{deadline?.item?.title}» буде встановлено строк <b className="text-ink">{deadline?.due_at?.replace("T", " о ")}</b>. Інші поля завдання не зміняться.</p>{compact && <div className="mt-4 space-y-2"><Input type="date" aria-label="Дата кінцевого строку" value={deadline?.due_at?.split("T")[0] || ""} onChange={(event) => setDeadline((current) => ({ ...current, due_at: event.target.value ? localDateTime(event.target.value, current.due_at.split("T")[1]) : "" }))} /><Input type="time" aria-label="Час кінцевого строку" value={deadline?.due_at?.split("T")[1] || ""} disabled={!deadline?.due_at} onChange={(event) => setDeadline((current) => ({ ...current, due_at: localDateTime(current.due_at.split("T")[0], event.target.value) }))} /></div>}<div className="mt-5 flex flex-wrap justify-end gap-2"><Button variant="outline" onClick={() => setDeadline(null)}>Скасувати</Button><Button disabled={!deadline?.due_at || (deadline.due_at.includes("T") && !crmDateTimePayload(deadline.due_at))} onClick={confirmDeadline}>Підтвердити</Button></div></Modal>
  </section>;
}
