import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/api/client";
import { listResult } from "@/lib/api-data";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { formatMoney } from "@/features/invoices/utils/money";
import { useReport, reportKeys } from "../hooks/useReports";
import { reportScope } from "../utils/reportFilters";
import { percent } from "../utils/reportFormatting";
import { ReportChart } from "../components/ReportChart";
import {
  ReportState,
  ReportSummary,
  ReportTable,
} from "../components/ReportTable";
import {
  employeeColumns,
  projectColumns,
  eventColumns,
  leadColumns,
  financeColumns,
} from "../components/reportColumns";
import { leadSources } from "../utils/reportLabels";
export function AggregateReportPage({ type, filters, onChange, onDetail }) {
  const { hasPermission: has, user } = useAuth();
  const query = useReport(type, filters);
  const stages = useQuery({
    queryKey: reportKeys.report(reportScope(user), "catalog/lead-stages", {}),
    queryFn: async ({ signal }) =>
      listResult(
        await apiClient.get("/lead-stages", { signal }),
        "lead-stages",
      ),
    enabled: type === "leads" && has("leads.view"),
    retry: false,
  });
  const stageNames = Object.fromEntries(
    (stages.isError ? [] : stages.data?.items || []).map((x) => [
      x.code,
      x.name,
    ]),
  );
  const data = query.data;
  const responsibleNames = Object.fromEntries((data?.by_responsible || []).filter(x => x.user_id && x.user_name).map(x => [x.user_id, x.user_name]));
  const columns =
    type === "employees"
      ? employeeColumns(onDetail)
      : type === "projects"
        ? projectColumns(onDetail)
        : type === "events"
          ? eventColumns(has)
          : type === "leads"
            ? leadColumns(has, stageNames, responsibleNames)
            : financeColumns(has);
  const keys = {
    employees: "user_id",
    projects: "project_id",
    events: "event_id",
    leads: "lead_id",
    finances: "invoice_id",
  };
  const titles = {
    employees: "Показники співробітників",
    projects: "Показники проєктів",
    events: "Події за період",
    leads: "Звернення за період",
    finances: "Рахунки за період",
  };
  return (
    <ReportState query={query}>
      {data && (
        <div className="space-y-4">
          {type === "employees" && (
            <p className="text-sm text-copy-muted">
              Завершені завдання враховуються за вибраний період; завдання в
              роботі та прострочені — станом на зараз. План розраховано backend
              за поточною індивідуальною ціллю.
            </p>
          )}
          {type === "events" && (
            <>
              <ReportSummary
                items={[
                  ["Усього подій", data.summary.total_events],
                  ["Заплановано", data.summary.planned_events],
                  ["Відбулося", data.summary.completed_events],
                  ["Перенесено", data.summary.postponed_events],
                  ["Скасовано", data.summary.canceled_events],
                  [
                    "Кількість операцій переносу",
                    data.summary.reschedule_operations,
                  ],
                ]}
              />
              <p className="text-xs text-copy-muted">
                Кількість подій і кількість операцій переносу — окремі
                показники.
              </p>
              <ReportChart
                title="Події за типами"
                items={data.by_type.map((x) => ({
                  key: x.event_type,
                  label: x.event_type_name,
                  value: x.count,
                  display: x.count,
                }))}
              />
            </>
          )}
          {type === "leads" && (
            <>
              <ReportSummary
                items={[
                  ["Нових звернень", data.summary.created_count],
                  ["Перетворено на клієнтів", data.summary.converted_count],
                  ["Відмов", data.summary.refused_count],
                  [
                    "Когортна конверсія",
                    percent(data.summary.conversion_percent),
                  ],
                ]}
              />
              <p className="text-sm text-copy-muted">
                Частка звернень, створених за вибраний період, які на момент
                формування звіту стали клієнтами. Технічно виключені звернення:{" "}
                {data.summary.technical_excluded_count}.
              </p>
              <div className="grid gap-4 lg:grid-cols-2">
                <ReportChart
                  title="Джерела звернень"
                  items={data.by_source.map((x) => ({
                    key: x.source,
                    label: leadSources[x.source] || "Інше",
                    value: x.count,
                    display: x.count,
                  }))}
                />
                <ReportChart
                  title="Звернення за агентствами"
                  items={(data.by_agency || []).map((x) => ({
                    key: x.agency_id || "unassigned",
                    label: x.agency_name || (x.agency_id ? "Назву агентства не надано" : "Без агентства"),
                    value: x.count,
                    display: x.count,
                  })).sort((a, b) => b.value - a.value)}
                  emptyMessage={!Array.isArray(data.by_agency) ? "Зведення за агентствами поки недоступне" : undefined}
                />
                <ReportChart
                  title="Поточні стадії"
                  items={data.by_stage.map((x) => ({
                    key: x.stage,
                    label: stageNames[x.stage] || "Назву стадії не надано",
                    value: x.count,
                    display: x.count,
                  }))}
                />
                <ReportChart
                  title="За відповідальними"
                  items={data.by_responsible.map((x) => ({
                    key: x.user_id || "unassigned",
                    label: x.user_name || "Не призначено",
                    value: x.count,
                    display: x.count,
                  }))}
                />
                <ReportChart
                  title="Причини відмов"
                  items={data.by_refusal_reason.map((x) => ({
                    key: x.reason || "unspecified",
                    label: x.reason || "Не вказано",
                    value: x.count,
                    display: x.count,
                  }))}
                />
              </div>
            </>
          )}
          {type === "finances" && (
            <div className="space-y-4">
              {data.summary_by_currency.map((x) => (
                <section key={x.currency} className="space-y-3">
                  <h2 className="section-title ">Валюта: {x.currency}</h2>
                  <ReportSummary
                    items={[
                      ["Виставлено рахунків", x.invoices_count],
                      [
                        "Сума виставлених рахунків",
                        formatMoney(x.invoiced_amount, x.currency),
                      ],
                      ["Оплачені рахунки", x.fully_paid_invoices_count],
                      [
                        "Частково оплачені рахунки",
                        x.partially_paid_invoices_count,
                      ],
                      ["Неоплачені рахунки", x.unpaid_invoices_count],
                      [
                        "Підтверджена сума оплат",
                        x.confirmed_paid_amount == null
                          ? "Немає підтверджених даних"
                          : formatMoney(x.confirmed_paid_amount, x.currency),
                      ],
                      [
                        "Підтверджений залишок",
                        x.confirmed_outstanding_amount == null
                          ? "Немає підтверджених даних"
                          : formatMoney(
                              x.confirmed_outstanding_amount,
                              x.currency,
                            ),
                      ],
                    ]}
                  />
                </section>
              ))}
            </div>
          )}
          <ReportTable
            title={titles[type]}
            rows={data.items}
            rowKey={(x) => x[keys[type]]}
            columns={columns}
            pagination={data}
            filters={filters}
            onChange={onChange}
          />
        </div>
      )}
    </ReportState>
  );
}
