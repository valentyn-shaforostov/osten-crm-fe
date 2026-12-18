import { CRM_TIME_ZONE } from "@/features/calendar/utils/calendarDates";
import { AlertCircle, RotateCcw } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function DashboardWidgetCard({ title, description, query, children }) {
  return <Card className="h-full min-w-0 p-3.5 sm:p-4">
    <div className="mb-3"><h2 className="section-title text-base  text-ink">{title}</h2>{description && <p className="mt-1 text-xs text-copy-muted">{description}</p>}</div>
    {query.isPending ? <div className="space-y-2" aria-label="Завантаження"><div className="h-10 animate-pulse rounded-lg bg-canvas-soft" /><div className="h-10 animate-pulse rounded-lg bg-canvas-soft" /><div className="h-10 animate-pulse rounded-lg bg-canvas-soft" /></div>
      : query.isError ? <div className="rounded-xl border border-danger/30 bg-danger/5 p-4 text-sm"><div className="flex gap-2 text-danger"><AlertCircle className="size-4 shrink-0" /><span>{query.error?.status === 403 ? "Немає доступу до даних віджета" : "Не вдалося завантажити дані"}</span></div><Button variant="outline" className="mt-3" onClick={() => query.refetch()}><RotateCcw className="size-4" />Повторити</Button></div>
        : children(query.data)}
  </Card>;
}

export const Empty = ({ children }) => <p className="rounded-xl bg-canvas-soft px-4 py-4 text-center text-sm text-copy-muted">{children}</p>;
export const itemsOf = (data, ...keys) => {
  for (const key of keys) if (Array.isArray(data?.[key])) return data[key];
  return Array.isArray(data) ? data : data?.items ?? data?.results ?? [];
};
export const titleOf = (item) => item?.title || item?.name || item?.number || "Без назви";
export const projectOf = (item) => item?.project?.name || item?.project_name || item?.project_title || item?.project?.number || item?.project_number || "Без проєкту";
export const formatDuration = (seconds) => {
  if (seconds == null) return "—";
  const total = Math.max(0, Math.round(Number(seconds) / 60));
  const h = Math.floor(total / 60); const m = total % 60;
  return [h && `${h} год`, m && `${m} хв`].filter(Boolean).join(" ") || "0 хв";
};
export function formatDateTime(value, timeOnly = false) {
  if (!value) return "—";
  const instant = new Date(value);
  if (!Number.isFinite(instant.getTime())) return "—";
  const time = { hour: "2-digit", minute: "2-digit", timeZone: CRM_TIME_ZONE };
  return new Intl.DateTimeFormat("uk-UA", timeOnly ? time : { ...time, day: "2-digit", month: "short" }).format(instant);
}
export const formatDate = (value) => value ? new Intl.DateTimeFormat("uk-UA", { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(value)) : "—";
export const money = (value, currency) => value == null ? "Дані недоступні" : new Intl.NumberFormat("uk-UA", { style: "currency", currency: currency || "UAH", maximumFractionDigits: 2 }).format(Number(value));
