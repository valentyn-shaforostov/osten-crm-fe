import { ExportButton } from "@/features/exports/ExportButton";
import { activityColumns } from "@/features/exports/exportColumns";
import { getProjectActivities } from "../api/activities.api";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { DirectoryPicker } from "@/features/imports/DirectoryPicker";
import { ActivitySummary } from "./ActivitySummary";
import { ActivityTable } from "./ActivityTable";
import { useProjectActivities, useProjectActivitiesSummary } from "../hooks/useActivities";

const PAGE_SIZE = 20;
export function ProjectActivities({ projectId, readOnly }) {
  const { hasPermission } = useAuth();
  const [page, setPage] = useState(1);
  const [dates, setDates] = useState({ date_from: "", date_to: "" });
  const [filters, setFilters] = useState({});
  const [employeeName, setEmployeeName] = useState("");
  const query = useProjectActivities(projectId, { ...filters, page, page_size: PAGE_SIZE, sort_by: "activity_date", sort_order: "desc" });
  const summary = useProjectActivitiesSummary(projectId, filters);
  const dateError = dates.date_from && dates.date_to && dates.date_from > dates.date_to;
  const employeeFilter = hasPermission("users.view") && ["time_entries.view_all", "time_entries.manage_all"].some(hasPermission);
  function filter(values) {
    setPage(1);
    setFilters((current) => ({ ...current, ...values }));
  }
  return <div className="min-w-0 space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="section-title">Активності проєкту</h2><ExportButton loadPage={(params, signal) => getProjectActivities(projectId, params, signal)} filters={{ ...filters, sort_by: "activity_date", sort_order: "desc" }} columns={activityColumns} filename="project_activities" /></div>
    <details className="rounded-xl border border-outline bg-surface p-3">
      <summary className="cursor-pointer font-semibold">Фільтри</summary>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <form className="space-y-2" onSubmit={(event) => {
          event.preventDefault();
          if (!dateError) filter({ date_from: dates.date_from || undefined, date_to: dates.date_to || undefined });
        }}>
          <Field label="Дата від"><Input type="date" value={dates.date_from} onChange={(event) => setDates({ ...dates, date_from: event.target.value })} /></Field>
          <Field label="Дата до"><Input type="date" value={dates.date_to} onChange={(event) => setDates({ ...dates, date_to: event.target.value })} /></Field>
          {dateError && <p className="text-sm text-danger">Початкова дата має передувати кінцевій.</p>}
          <Button type="submit" disabled={!!dateError}>Застосувати дати</Button>
        </form>
        <div className="space-y-2">
          <Field label="Оплачуваність"><Select value={String(filters.is_billable ?? "")} onChange={(event) => filter({
            is_billable: event.target.value === "" ? undefined : event.target.value === "true",
          })}>
            <option value="">Усі активності</option><option value="true">Оплачувані</option><option value="false">Неоплачувані</option>
          </Select></Field>
          {employeeFilter && <>
            <p className="text-sm">Співробітник · {employeeName || "Усі"}</p>
            <DirectoryPicker historical field="employee" label="Співробітник" onPick={(id, name) => { filter({ user_id: id }); setEmployeeName(name); }} />
            {employeeName && <Button variant="outline" onClick={() => { setEmployeeName(""); filter({ user_id: undefined }); }}>Усі співробітники</Button>}
          </>}
        </div>
      </div>
    </details>
    <ActivitySummary seconds={summary.data?.totalDurationSeconds} period={filters.date_from || filters.date_to ? "search" : "all"} />
    <ActivityTable query={query} page={page} pageSize={PAGE_SIZE} onPage={setPage} readOnly={readOnly} />
  </div>;
}
