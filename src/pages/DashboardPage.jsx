import { BriefcaseBusiness, Building2, Settings2, TrendingUp, Users, WalletCards } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/field";
import { DashboardSettingsDialog } from "@/features/dashboard/components/DashboardSettingsDialog";
import { DashboardWidgetRenderer } from "@/features/dashboard/components/DashboardWidgetRenderer";
import { dashboardWidgetComponents, fullWidthWidgets, halfWidthWidgets } from "@/features/dashboard/components/widgetRegistry";
import { useDashboard } from "@/features/dashboard/hooks/useDashboard";
import { errorMessage } from "@/lib/api-data";
import { cn } from "@/lib/utils";
import { useAuth } from "@/features/auth/hooks/useAuth";

const periods = [{ value: "today", label: "Сьогодні" }, { value: "week", label: "Тиждень" }, { value: "month", label: "Місяць" }];
const widgetList = (data) => {
  const list = Array.isArray(data) ? data : data?.widgets ?? data?.visible_widgets ?? data?.configuration?.widgets ?? [];
  return [...list].filter(x => x && (x.visible ?? true) && (x.allowed ?? true)).sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
};
const sectionMeta = {
  company: { label: "Компанія", icon: Building2 },
  workspace: { label: "Моя робота", icon: BriefcaseBusiness },
  team: { label: "Команда", icon: Users },
  sales: { label: "Продажі та маркетинг", icon: TrendingUp },
  finance: { label: "Фінанси", icon: WalletCards },
  other: { label: "Інше", icon: BriefcaseBusiness },
};
const sectionOrder = ["company", "workspace", "team", "sales", "finance", "other"];
const widgetSections = {
  my_tasks_today: "workspace", my_overdue_tasks: "workspace", my_events_today: "workspace",
  my_upcoming_hearings: "workspace", my_active_projects: "workspace", my_work_time: "workspace",
  weekly_calendar: "workspace", team_workload: "team", team_work_status: "team",
  new_leads: "sales", leads_funnel: "sales", lead_sources: "sales",
  financial_overview: "finance", unpaid_invoices: "finance",
};
function sectionOf(widget) {
  const raw = String(widget.group_code || widget.group || "").toLowerCase();
  if (["workspace", "work_space", "personal", "work"].includes(raw)) return "workspace";
  if (["team", "management"].includes(raw)) return "team";
  if (["sales", "marketing", "sales_marketing", "sales_and_marketing"].includes(raw)) return "sales";
  if (["finance", "financial"].includes(raw)) return "finance";
  return widgetSections[widget.code || widget.widget_code] || "other";
}
function layoutKind(widget) {
  const code = widget.code || widget.widget_code;
  return fullWidthWidgets.has(code) || halfWidthWidgets.has(code) ? "large" : "compact";
}
function layoutRuns(widgets) {
  return widgets.reduce((runs, widget) => {
    const kind = layoutKind(widget);
    const current = runs.at(-1);
    if (!current || current.kind !== kind) runs.push({ kind, widgets: [widget] });
    else current.widgets.push(widget);
    return runs;
  }, []);
}
export function DashboardPage() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams(); const selected = params.get("period"); const period = periods.some(x => x.value === selected) ? selected : "today";
  const dashboard = useDashboard(); const [settings, setSettings] = useState(false); const [notice, setNotice] = useState("");
  const widgets = useMemo(() => widgetList(dashboard.data), [dashboard.data]);
  const groupedWidgets = useMemo(() => widgets.reduce((groups, widget) => { const key = sectionOf(widget); (groups[key] ||= []).push(widget); return groups; }, {}), [widgets]);
  const { refetch } = dashboard;
  const refreshOnForbidden = useCallback(() => refetch(), [refetch]);
  const setPeriod = value => { const next = new URLSearchParams(params); value === "today" ? next.delete("period") : next.set("period", value); setParams(next, { replace: true }); };
  if (dashboard.isPending) return <section className="space-y-5"><div className="h-20 animate-pulse rounded-xl bg-surface" /><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 6 }, (_, i) => <div key={i} className="h-52 animate-pulse rounded-xl bg-surface" />)}</div></section>;
  if (dashboard.isError) return <section className="py-16 text-center"><h1 className="page-title  ">Головна</h1><p className="mt-3 text-danger">{dashboard.error?.status === 403 ? "Немає доступу до головної сторінки" : errorMessage(dashboard.error)}</p><Button className="mt-4" onClick={() => dashboard.refetch()}>Повторити</Button></section>;
  const available = widgets.length > 0;
  const availableSections = sectionOrder.filter(key => key === "company" || groupedWidgets[key]?.length);
  const requestedSection = params.get("section");
  const defaultSection = availableSections.find(key => key !== "company") || "company";
  const activeSection = availableSections.includes(requestedSection) ? requestedSection : defaultSection;
  const supported = (groupedWidgets[activeSection] || []).filter(x => dashboardWidgetComponents[x.code || x.widget_code]);
  const runs = layoutRuns(supported);
  const roleLabel = user?.role?.name || user?.role_name;
  const changeSection = value => { const next = new URLSearchParams(params); value === defaultSection ? next.delete("section") : next.set("section", value); setParams(next, { replace: true }); };
  return <section className="dashboard space-y-5"><header className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end"><div><h1 className="page-title   ">Головна</h1><p className="mt-1 text-sm text-copy-muted">Ваш робочий простір</p></div><Button variant="outline" onClick={() => setSettings(true)}><Settings2 className="size-4" />Налаштувати головну</Button></header><nav className="flex gap-1 overflow-x-auto rounded-2xl border border-outline bg-surface p-1.5" aria-label="Розділи головної сторінки">{availableSections.map(key => { const item = sectionMeta[key]; const Icon = item.icon; const label = key === "workspace" && roleLabel ? roleLabel : item.label; return <button type="button" key={key} aria-pressed={activeSection === key} onClick={() => changeSection(key)} className={cn("flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition", activeSection === key ? "bg-ink text-white shadow-sm" : "text-copy-muted hover:bg-canvas-soft hover:text-ink")}><Icon className="size-4" />{label}</button>; })}</nav>{activeSection !== "company" && <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="section-title  ">{activeSection === "workspace" && roleLabel ? roleLabel : sectionMeta[activeSection].label}</h2><p className="text-xs text-copy-muted">Доступні для вас показники та робочі інструменти</p></div>{activeSection !== "sales" && <div className="inline-flex rounded-xl border border-outline bg-surface p-1" aria-label="Період">{periods.map(item => <button type="button" key={item.value} aria-pressed={period === item.value} onClick={() => setPeriod(item.value)} className={cn("rounded-lg px-3 py-2 text-xs font-semibold", period === item.value ? "bg-ink text-white" : "text-copy-muted hover:bg-canvas-soft")}>{item.label}</button>)}</div>}</div>}{notice && <Notice>{notice}</Notice>}{activeSection === "company" ? <CompanyOverview /> : supported.length ? <div className="space-y-3">{runs.map((run, runIndex) => <div key={`${run.kind}-${runIndex}`} className={cn("grid grid-cols-1 items-start gap-3", activeSection === "team" ? "@min-[90rem]:grid-cols-2" : "md:grid-cols-2", activeSection !== "team" && run.kind === "compact" && "xl:grid-cols-4")}>{run.widgets.map(definition => { const code = definition.code || definition.widget_code; return <div key={code} className={cn("min-w-0", run.kind === "large" && fullWidthWidgets.has(code) && "md:col-span-2 xl:col-span-2")}><DashboardWidgetRenderer definition={definition} period={period} onForbidden={refreshOnForbidden} /></div>; })}</div>)}</div> : <div className="rounded-2xl border border-outline bg-surface p-10 text-center"><h2 className="section-title  ">У цьому розділі немає активних віджетів</h2><p className="mx-auto mt-2 max-w-xl text-sm text-copy-muted">{available ? "Немає підтримуваних віджетів для відображення." : dashboard.data?.available_widgets_count > 0 ? "Ви приховали всі віджети. Налаштуйте головну сторінку, щоб відображати потрібну інформацію." : "Для вашої ролі віджети ще не налаштовано адміністратором."}</p>{dashboard.data?.available_widgets_count > 0 && <Button className="mt-4" onClick={() => setSettings(true)}>Налаштувати головну</Button>}</div>}<DashboardSettingsDialog open={settings} onClose={() => setSettings(false)} onSaved={() => setNotice("Налаштування збережено")} /></section>;
}

function CompanyOverview() { return <div className="rounded-2xl border border-outline bg-surface p-8 sm:p-10"><div className="mx-auto max-w-2xl text-center"><span className="mx-auto grid size-12 place-items-center rounded-2xl bg-lime-soft text-ink"><Building2 className="size-6" /></span><h2 className="section-title mt-4  ">Загальний огляд компанії</h2><p className="mt-2 text-sm leading-6 text-copy-muted">Тут буде зібрано ключові показники компанії. Метрики з’являтимуться після додавання відповідних віджетів у backend registry.</p></div></div>; }
