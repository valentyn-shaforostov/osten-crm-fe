import { ExportButton } from "@/features/exports/ExportButton";
import { activityColumns, allActivityColumns } from "@/features/exports/exportColumns";
import { getMyActivities } from "@/features/activities/api/activities.api";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ActivityCreateDialog } from "@/features/activities/components/ActivityCreateDialog";
import { ActivitySummary } from "@/features/activities/components/ActivitySummary";
import { ActivityTable } from "@/features/activities/components/ActivityTable";
import { AllActivitiesTable } from "@/features/activities/components/AllActivitiesTable";
import { useMyActivities, useMyActivitiesSummary } from "@/features/activities/hooks/useActivities";
import { currentMonthRange } from "@/features/activities/utils/activity";
import { getReport } from "@/features/reports/api/reports.api";
import { useReport } from "@/features/reports/hooks/useReports";
import { presetRange, validateRange } from "@/features/reports/utils/reportFilters";

const PAGE_SIZE = 20;
export function ActivitiesPage() {
  const { user, hasPermission } = useAuth();
  const canViewAll = hasPermission("reports.time.view_all") && ["time_entries.view_all", "time_entries.manage_all"].some(hasPermission);
  const canCreate = ["time_entries.create", "time_entries.manage_all"].some(hasPermission);
  return <ActivitiesContent key={user?.id || "current"} canViewAll={canViewAll} canCreate={canCreate} />;
}

function ActivitiesContent({ canViewAll, canCreate }) {
  const [scope, setScope] = useState("mine");
  const all = scope === "all" && canViewAll;
  const [period, setPeriod] = useState("today");
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState("");
  const [sortOrder, setSortOrder] = useState("desc");
  const [dates, setDates] = useState({ from: "", to: "" });
  const [customRange, setCustomRange] = useState(null);
  const [rangeError, setRangeError] = useState("");
  const filters = useMemo(() => {
    if (period === "month") return { period: "all", ...currentMonthRange() };
    if (period === "search" && customRange) return { period: "all", date_from: customRange.from, date_to: customRange.to };
    return { period: period === "search" ? "all" : period };
  }, [period, customRange]);
  const params = useMemo(() => ({ ...filters, page, page_size: PAGE_SIZE, sort_by: "activity_date", sort_order: sortOrder }), [filters, page, sortOrder]);
  const reportParams = {
    ...(period === "today" ? presetRange("today") : { date_from: filters.date_from, date_to: filters.date_to }),
    page, page_size: PAGE_SIZE, sort_by: "date", sort_order: sortOrder,
  };
  const reportRangeError = all && period === "search" && customRange ? validateRange(reportParams) : "";
  const searchReady = (period !== "search" || Boolean(customRange)) && !reportRangeError;
  const mine = useMyActivities(params, { enabled: !all && searchReady });
  const mySummary = useMyActivitiesSummary(filters, { enabled: !all && searchReady });
  const company = useReport("time/entries", reportParams, all && searchReady);
  const query = all ? company : mine;
  const seconds = all ? (company.isError ? undefined : company.data?.totals?.total_seconds) : mySummary.data?.totalDurationSeconds;
  const changeScope = (value) => {
    setScope(value);
    setPage(1);
    setSortOrder("desc");
    setRangeError("");
    // Reports API requires a bounded period; omitting dates means the current month.
    if (value === "all" && period === "all") setPeriod("month");
  };
  const selectPeriod = (value) => { setPeriod(value); setRangeError(""); setPage(1); };
  const searchDates = (event) => {
    event.preventDefault();
    if (!dates.from || !dates.to) { setRangeError("Вкажіть початкову та кінцеву дату"); return; }
    if (dates.from > dates.to) { setRangeError("Початкова дата не може бути пізнішою за кінцеву"); return; }
    const error = all ? validateRange({ date_from: dates.from, date_to: dates.to }) : "";
    if (error) { setRangeError(error); return; }
    setRangeError(""); setCustomRange({ ...dates }); setPage(1);
  };
  const periods = [["today", "Сьогодні"], ["month", "Цей місяць"], ...(!all ? [["all", "За весь час"]] : []), ["search", "Пошук"]];
  return <section className="space-y-5">
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div><h1 className="page-title">Активності</h1><p className="mt-1 text-copy-muted">{all ? "Облік робочого часу всіх співробітників" : "Облік вашого робочого часу"}</p></div>
      {canCreate && <Button onClick={() => setCreating(true)}><Plus className="size-4" />Додати активність</Button>}
    </header>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div role="tablist" aria-label="Активності співробітників" className="inline-flex rounded-xl border border-outline bg-surface p-1">
        {[["mine", "Мої"], ...(canViewAll ? [["all", "Усі"]] : [])].map(([value, label]) => <button key={value} type="button" role="tab" aria-selected={(all ? "all" : "mine") === value} className={`rounded-lg px-4 py-2 text-sm font-semibold ${(all ? "all" : "mine") === value ? "bg-ink text-white" : "text-copy-muted"}`} onClick={() => changeScope(value)}>{label}</button>)}
      </div>
      <ExportButton key={all ? "all" : "mine"} loadPage={all ? (params, signal) => getReport("time/entries", params, signal) : getMyActivities} filters={all ? reportParams : params} disabled={!searchReady} columns={all ? allActivityColumns : activityColumns} filename={all ? "all_activities" : "activities"} />
    </div>
    {notice && <p className="rounded-xl bg-lime-soft p-3 text-sm font-semibold">{notice}</p>}
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="inline-flex max-w-full overflow-x-auto rounded-xl border border-outline bg-surface p-1" role="tablist" aria-label="Період активностей">
        {periods.map(([value, label]) => <button key={value} type="button" role="tab" aria-selected={period === value} className={`shrink-0 rounded-lg px-4 py-2 text-sm font-semibold ${period === value ? "bg-ink text-white" : "text-copy-muted"}`} onClick={() => selectPeriod(value)}>{label}</button>)}
      </div>
      <select aria-label="Сортування за датою" className="h-10 rounded-xl border border-outline bg-surface px-3 text-sm" value={sortOrder} onChange={(event) => { setSortOrder(event.target.value); setPage(1); }}><option value="desc">Спочатку нові</option><option value="asc">Спочатку старі</option></select>
    </div>
    {period === "search" && <form className="rounded-xl border border-outline bg-surface p-4" onSubmit={searchDates}>
      <h2 className="section-title mb-1">Пошук активностей</h2><p className="mb-4 text-sm text-copy-muted">Вкажіть період, за який потрібно переглянути активності</p>
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-44 flex-1 text-xs font-semibold text-copy-muted">Від<Input className="mt-1" type="date" value={dates.from} onChange={(event) => setDates(value => ({ ...value, from: event.target.value }))} /></label>
        <label className="min-w-44 flex-1 text-xs font-semibold text-copy-muted">До<Input className="mt-1" type="date" value={dates.to} onChange={(event) => setDates(value => ({ ...value, to: event.target.value }))} /></label>
        <Button type="submit"><Search className="size-4" />Знайти</Button>
      </div>
      {(rangeError || reportRangeError) && <p role="alert" className="mt-2 text-xs text-danger">{rangeError || reportRangeError}</p>}
      {customRange && <p className="mt-2 text-xs text-copy-muted">Показано активності з {customRange.from} до {customRange.to}</p>}
    </form>}
    {searchReady ? <>
      <ActivitySummary seconds={seconds} period={period} />
      {all ? <AllActivitiesTable query={query} page={page} pageSize={PAGE_SIZE} onPage={setPage} /> : <ActivityTable query={query} page={page} pageSize={PAGE_SIZE} onPage={setPage} />}
    </> : <Card className="p-12 text-center text-sm text-copy-muted">{reportRangeError || "Вкажіть початкову та кінцеву дату, щоб знайти активності"}</Card>}
    <ActivityCreateDialog open={creating} onClose={() => setCreating(false)} onCreated={() => setNotice("Активність успішно додано")} />
  </section>;
}
