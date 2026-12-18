import { DataTable } from "@/components/ui/data-table";
import { reconciliationRequired } from "@/features/finances/utils/finance";
import { Link } from "react-router-dom";
import { DashboardWidgetCard, Empty, formatDate, formatDuration, itemsOf, money, projectOf } from "@/features/dashboard/components/DashboardWidgetCard";
import { PAYMENT_STATUSES } from "@/features/invoices/utils/invoiceLabels";

const value = (x) => x == null ? <span className="text-copy-faint">Немає даних</span> : x;
const Table = ({ heads, rows, className = "" }) => <div className="overflow-x-auto"><DataTable className={`w-full min-w-130 text-left ${className}`}><thead className="text-copy-muted"><tr>{heads.map(x => <th className="border-b border-outline p-2" key={x}>{x}</th>)}</tr></thead><tbody>{rows}</tbody></DataTable></div>;
const teamTableClassName = "min-w-0 lg:table-fixed lg:[&_:is(th,td)]:px-1.5 lg:[&_:is(th,td)]:[overflow-wrap:anywhere] lg:[&_th:first-child]:w-[42%] max-lg:[&_td:first-child]:col-span-full";
const employeeName = (row) => {
  const person = row?.employee || row?.user || row?.member || row;
  return person?.full_name
    || person?.name
    || person?.display_name
    || [person?.first_name, person?.last_name].filter(Boolean).join(" ")
    || row?.employee_name
    || row?.user_name
    || person?.email
    || "Співробітник";
};
function EmployeeName({ row }) {
  const name = employeeName(row);
  return <span className="block overflow-hidden text-ellipsis whitespace-nowrap" title={name}>{name}</span>;
}
const employeeKey = (row, index) => row?.employee_id || row?.user_id || row?.employee?.id || row?.user?.id || row?.member?.id || row?.id || index;
const formatPercent = (percent) => Number(percent).toLocaleString("uk-UA", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export function MyWorkTimeWidget({ definition, query, period }) { return <DashboardWidgetCard title={definition.title || "Мій робочий час"} query={query}>{data => { const percent = Number(data?.completion_percent || 0); const breakdown = itemsOf(data, "daily_breakdown"); const max = Math.max(...breakdown.map(x => Number(x.total_seconds ?? x.seconds ?? 0)), 1); return <div className="space-y-4"><div className="grid grid-cols-2 gap-3 text-sm"><Stat label="Факт" v={formatDuration(data?.total_seconds)} /><Stat label="Ціль" v={data?.target_minutes == null ? "Не встановлено" : formatDuration(data.target_minutes * 60)} /></div>{data?.target_minutes == null ? <p className="text-sm text-copy-muted">Ціль робочого часу не встановлено</p> : <><div className="h-2.5 overflow-hidden rounded-full bg-canvas-soft"><div className="h-full rounded-full bg-lime-dark" style={{ width: `${Math.min(100, Math.max(0, percent))}%` }} /></div><p className="text-sm font-bold">Виконано: {percent.toLocaleString("uk-UA")}%</p><p className="text-sm text-copy-muted">{Number(data.exceeded_seconds) > 0 ? `Понад ціль: ${formatDuration(data.exceeded_seconds)}` : `Залишилось: ${formatDuration(data.remaining_seconds)}`}</p></>}<p className="text-2xl font-extrabold">{Number(data?.decimal_hours ?? Number(data?.total_seconds || 0) / 3600).toLocaleString("uk-UA", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} год</p>{period !== "today" && breakdown.length > 0 && <div className="flex h-32 items-end gap-1.5" aria-label="Розподіл робочого часу">{breakdown.map((day, i) => { const seconds = Number(day.total_seconds ?? day.seconds ?? 0); return <div key={day.date || i} className="group flex min-w-0 flex-1 flex-col items-center justify-end gap-1" title={`${day.date}: ${formatDuration(seconds)}`}><div className="w-full rounded-t bg-lime-dark" style={{ height: `${Math.max(seconds ? 4 : 0, seconds / max * 90)}px` }} /><span className="max-w-full truncate text-[9px] text-copy-faint">{String(day.label || day.date || "").slice(-5)}</span></div>; })}</div>}</div>; }}</DashboardWidgetCard>; }
const Stat = ({ label, v }) => <div className="rounded-xl bg-canvas-soft p-3"><span className="text-xs text-copy-muted">{label}</span><b className="mt-1 block">{v}</b></div>;
export const TeamWorkloadWidget = ({ definition, query }) => <DashboardWidgetCard title={definition.title || "Завантаженість команди"} query={query}>{data => { const rows = itemsOf(data, "employees", "team", "members"); return rows.length ? <Table className={teamTableClassName} heads={["Співробітник", "Ціль", "Факт", "Виконання", "Відхилення"]} rows={rows.map((x, i) => { const deviation = x.deviation_seconds ?? x.difference_seconds; return <tr key={employeeKey(x, i)}>{[<EmployeeName row={x} />, formatDuration(x.target_seconds ?? (x.target_minutes == null ? null : x.target_minutes * 60)), formatDuration(x.total_seconds ?? x.actual_seconds), x.completion_percent == null ? null : `${formatPercent(x.completion_percent)}%`, deviation == null ? null : `${deviation > 0 ? "+" : deviation < 0 ? "−" : ""}${formatDuration(Math.abs(deviation))}`].map((v, j) => <td className="border-b border-outline p-2" key={j}>{value(v)}</td>)}</tr>; })} /> : <Empty>Дані команди відсутні</Empty>; }}</DashboardWidgetCard>;
export const TeamWorkStatusWidget = ({ definition, query }) => <DashboardWidgetCard title={definition.title || "Стан роботи команди"} query={query}>{data => { const rows = itemsOf(data, "employees", "team", "members"); return rows.length ? <Table className={`${teamTableClassName} lg:[&_th:nth-child(2)]:w-[22%] lg:[&_th:nth-child(n+4)]:w-[10%]`} heads={["Співробітник", "Відкриті завдання", "Прострочені", "Події", "Проєкти"]} rows={rows.map((x, i) => <tr key={employeeKey(x, i)}>{[<EmployeeName row={x} />, x.open_tasks ?? x.open_tasks_count, x.overdue_tasks ?? x.overdue_tasks_count, x.upcoming_events ?? x.upcoming_events_count, x.active_projects ?? x.active_projects_count].map((v, j) => <td className="border-b border-outline p-2" key={j}>{value(v)}</td>)}</tr>)} /> : <Empty>Дані команди відсутні</Empty>; }}</DashboardWidgetCard>;
const dashboardPeriods = [{ value: "today", label: "Сьогодні" }, { value: "week", label: "Тиждень" }, { value: "month", label: "Місяць" }];
export const NewLeadsWidget = ({ definition, query, period, onPeriodChange }) => <DashboardWidgetCard title={definition.title || "Нові звернення"} query={query}>{data => <div className="space-y-4"><div className="flex flex-wrap gap-1 rounded-xl bg-canvas-soft p-1" aria-label="Період нових звернень">{dashboardPeriods.map(item => <button type="button" key={item.value} onClick={() => onPeriodChange?.(item.value)} className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${period === item.value ? "bg-ink text-white" : "text-copy-muted hover:bg-surface"}`}>{item.label}</button>)}</div><div className="grid grid-cols-2 gap-3"><Stat label="Нові" v={data?.count ?? data?.total ?? data?.new_count ?? 0} /><Stat label="Очікують обробки" v={data?.pending_count ?? data?.awaiting_processing ?? data?.waiting_count ?? 0} /></div></div>}</DashboardWidgetCard>;
const metricCount = item => {
  const container = item?.metrics || item?.stats || item?.statistics || item?.stage || item;
  const explicit = [
    item?.lead_count, item?.leads_count, item?.total_leads, item?.leads_total,
    item?.quantity, Array.isArray(item?.leads) ? item.leads.length : item?.leads,
    container?.lead_count, container?.leads_count, container?.total_leads,
    container?.leads_total, container?.quantity,
    Array.isArray(container?.leads) ? container.leads.length : container?.leads,
    item?.count, item?.total, item?.value, container?.count, container?.total, container?.value,
  ].map(Number).filter(Number.isFinite);
  const discovered = [];
  const visit = (value, depth = 0) => {
    if (!value || typeof value !== "object" || depth > 2) return;
    Object.entries(value).forEach(([key, nested]) => {
      if (/^(id|.*_id|sort_order|order|position|status_code)$/i.test(key)) return;
      if (/(lead|count|total|quantity|number)/i.test(key)) {
        const number = Array.isArray(nested) ? nested.length : Number(nested);
        if (Number.isFinite(number)) discovered.push(number);
      }
      if (nested && typeof nested === "object" && !Array.isArray(nested)) visit(nested, depth + 1);
    });
  };
  visit(item);
  const values = [...explicit, ...discovered];
  return values.find(number => number > 0) ?? values[0] ?? null;
};
const metricLabel = item => item?.name || item?.stage_name || item?.label || item?.stage?.name || item?.source_name || item?.source?.name || "Не вказано";
function metricRows(data, keys) {
  for (const key of keys) {
    const candidate = data?.[key];
    if (Array.isArray(candidate)) return candidate;
    if (candidate && typeof candidate === "object") {
      const nested = candidate.stages || candidate.items || candidate.data;
      if (Array.isArray(nested)) return nested;
      return Object.entries(candidate).map(([name, entry]) => typeof entry === "object" ? { name, ...entry } : { name, count: entry });
    }
  }
  return itemsOf(data);
}
function Bars({ items }) { const counts = items.map(metricCount); const max = Math.max(...counts.filter(x => x != null), 1); return <div className="space-y-2.5">{items.map((x, i) => { const count = counts[i]; return <div key={x.id || x.stage_id || x.code || i}><div className="mb-1 flex justify-between gap-3 text-xs"><span>{metricLabel(x)}</span><b>{count == null ? "Дані недоступні" : count}</b></div><div className="h-2 rounded bg-canvas-soft"><div className="h-full rounded bg-lime-dark" style={{ width: `${count == null ? 0 : count / max * 100}%` }} /></div></div>; })}</div>; }
const funnelPeriods = [{ value: "today", label: "День" }, { value: "month", label: "Місяць" }, { value: "all", label: "Увесь час" }];
export const LeadsFunnelWidget = ({ definition, query, period, onPeriodChange }) => <DashboardWidgetCard title={definition.title || "Воронка продажів"} query={query}>{data => { const rows = metricRows(data, ["stages", "funnel", "stage_distribution", "leads_by_stage", "distribution"]); return <div className="space-y-4"><div className="flex flex-wrap gap-1 rounded-xl bg-canvas-soft p-1 sm:w-fit" aria-label="Період воронки продажів">{funnelPeriods.map(item => <button type="button" key={item.value} onClick={() => onPeriodChange?.(item.value)} className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${period === item.value ? "bg-ink text-white" : "text-copy-muted hover:bg-surface"}`}>{item.label}</button>)}</div>{rows.length ? <Bars items={rows} /> : <Empty>Дані воронки відсутні</Empty>}</div>; }}</DashboardWidgetCard>;
export const LeadSourcesWidget = ({ definition, query }) => <DashboardWidgetCard title={definition.title || "Джерела звернень"} query={query}>{data => { const rows = metricRows(data, ["sources", "categories", "source_distribution", "leads_by_source"]); return rows.length ? <Bars items={rows} /> : <Empty>Дані про джерела відсутні</Empty>; }}</DashboardWidgetCard>;
function financialRows(data) {
  const values = data?.currencies || data?.totals_by_currency || data?.by_currency || data?.totals || data?.items;
  if (Array.isArray(values)) return values;
  if (values && typeof values === "object") return Object.entries(values).map(([currency, amount]) => typeof amount === "object" ? { currency, ...amount } : { currency, total_invoiced: amount });
  return data ? [data] : [];
}
const invoicedValue = item => item?.total_invoiced ?? item?.invoiced_amount ?? item?.invoiced ?? item?.issued_amount ?? item?.issued_invoices_amount ?? item?.invoices_issued_amount;
const outstandingValue = item => item?.total_outstanding ?? item?.outstanding_amount ?? item?.outstanding ?? item?.outstanding_debt ?? item?.outstanding_balance ?? item?.unpaid_amount;
export const FinancialOverviewWidget = ({ definition, query }) => <DashboardWidgetCard title={definition.title || "Фінансовий огляд"} query={query}>{data => { const rows = financialRows(data); return <div className="space-y-3">{rows.map((item, index) => { const currency = item.currency || item.currency_code || data?.currency || "UAH"; return <section key={`${currency}-${index}`} className="rounded-xl border border-outline p-3">{(rows.length > 1 || item.currency || item.currency_code) && <div className="mb-2 text-xs font-bold text-copy-muted">{currency}</div>}<div className="grid gap-2 sm:grid-cols-2"><Stat label="Виставлено за період" v={money(invoicedValue(item), currency)} /><Stat label="Непогашена заборгованість станом на зараз" v={money(outstandingValue(item), currency)} /></div></section>; })}</div>; }}</DashboardWidgetCard>;
export const UnpaidInvoicesWidget = ({ definition, query }) => <DashboardWidgetCard title={definition.title || "Неоплачені рахунки"} query={query}>{data => { const rows = itemsOf(data, "invoices", "unpaid_invoices"); return rows.length ? <Table heads={["Рахунок", "Проєкт", "Клієнт", "Сума", "Залишок", "Дата", "Статус"]} rows={rows.map((x, i) => { const id = x.id || x.invoice_id; const cells = [x.number || x.invoice_number || x.invoice_no, projectOf(x), x.client?.name || x.client_name, money(x.amount ?? x.total_amount ?? x.invoice_amount, x.currency || x.currency_code), money(reconciliationRequired(x) ? null : Object.hasOwn(x, "outstanding_amount") ? x.outstanding_amount : x.unpaid_amount ?? x.balance ?? x.amount_due, x.currency || x.currency_code), formatDate(x.date || x.invoice_date || x.issued_at || x.created_at), reconciliationRequired(x) ? "Потрібна звірка оплат" : PAYMENT_STATUSES[x.payment_status ?? x.status] || x.status_name || x.payment_status || x.status]; return <tr key={id || i}>{cells.map((v, j) => <td className="border-b border-outline p-2" key={j}>{j === 0 && id ? <Link className="font-semibold hover:underline" to={x.project_id ? `/projects/${x.project_id}?tab=finance` : "/invoices"}>{v || "—"}</Link> : v || "—"}</td>)}</tr>; })} /> : <Empty>Неоплачених рахунків немає</Empty>; }}</DashboardWidgetCard>;
