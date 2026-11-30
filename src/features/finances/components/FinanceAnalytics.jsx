import { DataTable } from "@/components/ui/data-table";
import { useState } from "react";
import { Field, Select } from "@/components/ui/field";
import { ReportChart } from "@/features/reports/components/ReportChart";
import { useFinanceQuery } from "../hooks/useFinances";
import { money } from "../utils/finance";
import { FinanceState, FinanceSummaryCards } from "./FinanceShared";
export function FinanceAnalytics({
  filters,
  projectId,
  compact = false,
  overview = true,
  categoryScope,
  cashFlow = true,
  categories = true,
}) {
  const [group, setGroup] = useState("day");
  const summary = useFinanceQuery(
    projectId ? "project" : "overview",
    filters,
    overview,
    projectId,
  );
  const cash = useFinanceQuery(
    "cashFlow",
    { ...filters, group_by: group },
    !projectId && cashFlow,
  );
  const category = useFinanceQuery(
    "byCategory",
    {
      ...filters,
      ...(categoryScope ? { scope: categoryScope } : {}),
      ...(projectId ? { project_id: projectId, scope: "project" } : {}),
    },
    categories,
  );
  const series = {
    received_payments: "Надходження",
    company_expenses: "Витрати фірми",
    project_expenses: "Витрати проєктів",
    cash_result: "Грошовий результат",
  };
  return (
    <div className={compact ? "space-y-2 text-xs" : "space-y-5"}>
      {overview && (
        <FinanceState query={summary}>
          <FinanceSummaryCards compact={compact} data={summary.isError ? null : summary.data} />
        </FinanceState>
      )}
      {!projectId && cashFlow && (
        <>
          <Field label="Групування руху коштів">
            <Select value={group} onChange={(e) => setGroup(e.target.value)}>
              <option value="day">По днях</option>
              <option value="month">По місяцях</option>
            </Select>
          </Field>
          <FinanceState query={cash}>
            {!cash.data?.by_currency.length && (
              <p>Немає руху коштів за період</p>
            )}
            {cash.data?.by_currency.map((currency) => (
              <section key={currency.currency} className="space-y-3">
                <h2 className="section-title  ">
                  Рух коштів · {currency.currency}
                </h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {Object.entries(series).map(([key, label]) => (
                    <ReportChart
                      key={key}
                      title={label}
                      items={currency.items.map((x) => ({
                        key: x.period,
                        label: x.period,
                        value: x[key],
                        display: money(x[key], currency.currency),
                      }))}
                    />
                  ))}
                </div>
              </section>
            ))}
          </FinanceState>
        </>
      )}
      {categories && (
        <FinanceState query={category}>
          {!category.data?.by_currency.length && (
            <p>Немає витрат за категоріями</p>
          )}
          {category.data?.by_currency.map((currency) => (
            <section key={currency.currency} className="space-y-3">
              {!compact && <ReportChart
                title={`Витрати за категоріями · ${currency.currency}`}
                items={currency.items.map((x) => ({
                  key: x.category_id,
                  label: x.category_name,
                  value: x.amount,
                  display: money(x.amount, currency.currency),
                }))}
              />}
              <div className="overflow-hidden rounded-xl border border-outline bg-surface">
                <DataTable mobile="scroll" className="data-table w-full text-left ">
                  <thead>
                    <tr>
                      <th className="">Категорія</th>
                      <th>Сума</th>
                      <th>Кількість витрат</th>
                    </tr>
                  </thead>
                  <tbody>
                    {currency.items.map((x) => (
                      <tr
                        className="border-t border-outline"
                        key={x.category_id}
                      >
                        <td className="">{x.category_name}</td>
                        <td>{money(x.amount, currency.currency)}</td>
                        <td>{x.expenses_count}</td>
                      </tr>
                    ))}
                  </tbody>
                </DataTable>
              </div>
            </section>
          ))}
        </FinanceState>
      )}
    </div>
  );
}
