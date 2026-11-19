import { useReport } from "../hooks/useReports";
import { ReportChart } from "../components/ReportChart";
import {
  ReportState,
  ReportSummary,
  ReportTable,
} from "../components/ReportTable";
import { entryColumns } from "../components/reportColumns";
import { hours, reportDate } from "../utils/reportFormatting";
export function TimeReportPage({ filters, onChange, canViewAll }) {
  const summary = useReport("time", filters);
  const entries = useReport("time/entries", filters);
  const denied = [summary, entries].find(
    (query) => query.isError && [401, 403, 404].includes(query.error?.status),
  );
  if (denied) return <ReportState query={denied} />;
  return (
    <div className="space-y-4">
      <ReportState query={summary}>
        {summary.data && (
          <>
            <ReportSummary
              items={[
                [
                  "Відпрацьовано годин",
                  hours(summary.data.summary.total_hours),
                ],
                ["Кількість записів часу", summary.data.summary.entries_count],
                ["Співробітників", summary.data.summary.employees_count],
                ["Проєктів", summary.data.summary.projects_count],
              ]}
            />
            <ReportChart
              variant="daily"
              title="Робочий час за днями, год"
              items={summary.data.by_day.map((x) => ({
                key: x.date,
                label: reportDate(x.date),
                value: x.total_hours,
                display: hours(x.total_hours),
              }))}
            />
            <div className="grid min-w-0 gap-4 xl:grid-cols-2">
              <ReportTable
                title={
                  canViewAll ? "Час за співробітниками" : "Мій робочий час"
                }
                rows={summary.data.by_employee}
                rowKey={(x) => x.user_id}
                columns={[
                  {
                    key: "user_name",
                    label: "Співробітник",
                    render: (x) => (
                      <button
                        className="rounded font-semibold underline"
                        onClick={() => onChange({ user_id: x.user_id })}
                      >
                        {x.user_name}
                      </button>
                    ),
                  },
                  {
                    key: "total_hours",
                    label: "Відпрацьовано",
                    render: (x) => hours(x.total_hours),
                  },
                ]}
              />
              <ReportTable
                title="Час за проєктами"
                rows={summary.data.by_project}
                rowKey={(x) => x.project_id || "unassigned"}
                columns={[
                  {
                    key: "project_name",
                    label: "Проєкт",
                    render: (x) =>
                      x.project_id ? (
                        <button
                          className="rounded font-semibold underline"
                          onClick={() => onChange({ project_id: x.project_id })}
                        >
                          {x.project_name}
                        </button>
                      ) : (
                        "Без проєкту"
                      ),
                  },
                  {
                    key: "total_hours",
                    label: "Відпрацьовано",
                    render: (x) => hours(x.total_hours),
                  },
                ]}
              />
            </div>
          </>
        )}
      </ReportState>
      <ReportState query={entries}>
        {entries.data && (
          <ReportTable
            title="Докладні записи часу"
            compact
            rows={entries.data.items}
            columns={entryColumns(onChange)}
            rowKey={(x) => x.time_entry_id}
            pagination={entries.data}
            filters={filters}
            onChange={onChange}
            footer={`Усього: ${hours(entries.data.totals.total_hours)}`}
          />
        )}
      </ReportState>
    </div>
  );
}
