import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useReport } from "../hooks/useReports";
import { ReportChart } from "../components/ReportChart";
import {
  ReportState,
  ReportSummary,
  ReportTable,
} from "../components/ReportTable";
import { Completion, ProjectStatus } from "../components/ReportIndicators";
import { ClientReportDialog } from "../components/ClientReportDialog";
import { hasTimeAccess, reportUrl } from "../utils/reportFilters";
import { hours, reportDate } from "../utils/reportFormatting";
export function ReportDetailPage({ type, id, filters }) {
  const query = useReport(`${type}/${encodeURIComponent(id)}`, filters);
  const { hasPermission: has, user } = useAuth();
  const [clientOpen, setClientOpen] = useState(false);
  const employee = type === "employees";
  const data = query.data;
  const targetUser = employee ? id : filters.user_id;
  const canTime =
    hasTimeAccess(has) &&
    (has("reports.time.view_all") || !targetUser || targetUser === user?.id);
  return (
    <ReportState query={query}>
      {data && (
        <div className="space-y-4">
          <header className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">
                {employee ? data.user.name : data.project.name}
              </h2>
              {!employee && (
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <p className="text-sm">Клієнт: {data.client?.name || "—"}</p>
                  <ProjectStatus value={data.project.status} />
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {canTime && (
                <Link
                  className="rounded-xl border border-outline bg-surface px-4 py-2 text-sm font-semibold"
                  to={reportUrl(
                    "time",
                    filters,
                    employee
                      ? { user_id: id, project_id: filters.project_id }
                      : { project_id: id, user_id: filters.user_id },
                  )}
                >
                  Переглянути роботи
                </Link>
              )}
              {!employee &&
                (has("reports.export_client") ||
                  has("reports.export_internal")) && (
                  <Button onClick={() => setClientOpen(true)}>
                    Звіт для клієнта
                  </Button>
                )}
            </div>
          </header>
          {employee ? (
            <>
              <ReportSummary
                items={[
                  ["Відпрацьовано", hours(data.summary.actual_hours)],
                  [
                    "План за поточною ціллю",
                    data.summary.target_hours == null
                      ? "План не визначено"
                      : hours(data.summary.target_hours),
                  ],
                  [
                    "Виконання плану",
                    <Completion
                      key="completion"
                      value={data.summary.completion_percent}
                    />,
                  ],
                ]}
              />
              <p className="text-xs text-copy-muted">
                План використовує поточну індивідуальну ціль. Історичні цілі
                недоступні.
              </p>
              <ReportSummary
                items={[
                  ["Завершено завдань за період", data.tasks.completed_count],
                  ["Зараз у роботі", data.tasks.in_progress_count],
                  ["Зараз прострочено", data.tasks.overdue_count],
                ]}
              />
            </>
          ) : (
            <ReportSummary
              items={[
                ["Відпрацьовано", hours(data.summary.total_hours)],
                ["Співробітників", data.summary.employees_count],
                ["Завдань", data.summary.tasks_count],
                ["Завершених завдань", data.summary.completed_tasks_count],
                ["Проведених подій", data.summary.completed_events_count],
              ]}
            />
          )}
          <ReportChart
            variant="daily"
            title="Робочий час за днями, год"
            items={data.by_day.map((x) => ({
              key: x.date,
              label: reportDate(x.date),
              value: employee ? x.actual_hours : x.total_hours,
              display: hours(employee ? x.actual_hours : x.total_hours),
            }))}
          />
          {employee ? (
            <ReportTable
              title="Розподіл часу за проєктами"
              rows={data.by_project}
              rowKey={(x) => x.project_id || "unassigned"}
              columns={[
                { key: "project_name", label: "Проєкт" },
                {
                  key: "total_hours",
                  label: "Відпрацьовано",
                  render: (x) => hours(x.total_hours),
                },
              ]}
            />
          ) : (
            <>
              <ReportTable
                title="Розподіл часу за співробітниками"
                rows={data.by_employee}
                rowKey={(x) => x.user_id}
                columns={[
                  { key: "user_name", label: "Співробітник" },
                  {
                    key: "total_hours",
                    label: "Відпрацьовано",
                    render: (x) => hours(x.total_hours),
                  },
                ]}
              />
              <ReportTable
                title="Розподіл часу за завданнями"
                rows={data.by_task}
                rowKey={(x) => x.task_id || "unassigned"}
                columns={[
                  { key: "task_title", label: "Завдання" },
                  {
                    key: "total_hours",
                    label: "Відпрацьовано",
                    render: (x) => hours(x.total_hours),
                  },
                ]}
              />
            </>
          )}
          {clientOpen && !employee && (
            <ClientReportDialog
              project={data.project}
              period={filters}
              onClose={() => setClientOpen(false)}
            />
          )}
        </div>
      )}
    </ReportState>
  );
}
