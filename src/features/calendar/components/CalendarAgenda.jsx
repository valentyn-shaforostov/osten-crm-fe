import { EVENT_STATUSES } from "@/features/events/utils/eventLabels";
import { TASK_STATUSES } from "@/features/tasks/utils/taskLabels";
import { CalendarDays, ChevronRight, ListTodo, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { periodLabel, todayKey } from "@/features/calendar/utils/calendarDates";

export function CalendarAgenda({ items, date, onOpen, onCreate }) {
  const byDate = new Map();
  for (const item of items) {
    if (!item.dateKey) continue;
    if (!byDate.has(item.dateKey)) byDate.set(item.dateKey, []);
    byDate.get(item.dateKey).push(item);
  }
  const dates = [...byDate.keys()].sort();
  const today = todayKey();
  return (
    <div className="divide-y divide-outline">
      {(dates.length ? dates : [date]).map((day) => (
        <section key={day} className="space-y-2 p-3">
          <header className="flex min-w-0 items-center gap-2">
            <h3 className="min-w-0 flex-1 font-semibold capitalize">{periodLabel("day", day)}{day === today && " · Сьогодні"}</h3>
            {onCreate && <Button size="icon" variant="outline" className="shrink-0" aria-label="Додати подію" title="Додати подію" onClick={() => onCreate(day)}><Plus aria-hidden="true" className="size-4" /></Button>}
          </header>
          {byDate.get(day) && (
            <ul className="space-y-2">
              {[...byDate.get(day)].sort((a, b) => a.time.localeCompare(b.time)).map((item) => {
                const status = (item.entity_type === "task" ? TASK_STATUSES : EVENT_STATUSES)[item.status];
                const Icon = item.entity_type === "task" ? ListTodo : CalendarDays;
                return (
                  <li key={item.calendar_id}>
                    <button type="button" onClick={() => onOpen(item)} className="flex min-h-11 w-full items-center gap-3 rounded-xl border border-outline bg-canvas-soft px-3 py-2 text-start">
                      <Icon aria-hidden="true" className="size-4 shrink-0" />
                      <span className="min-w-0 flex-1 wrap-anywhere">
                        <span className="block font-semibold">{item.title}</span>
                        <span className="block text-xs text-copy-muted">
                          {item.time || "Увесь день"}{status && ` · ${status}`}{item.project?.name || item.project_name ? ` · ${item.project?.name || item.project_name}` : ""}{item.is_overdue && " · Прострочено"}
                        </span>
                      </span>
                      <ChevronRight aria-hidden="true" className="size-4 shrink-0" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}
