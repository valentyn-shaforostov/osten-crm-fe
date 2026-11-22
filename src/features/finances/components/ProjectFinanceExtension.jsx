import { useState } from "react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { presetRange, validDate } from "@/features/reports/utils/reportFilters";
import { FinancePeriod, CurrencyFilter } from "./FinanceShared";
import { FinanceAnalytics } from "./FinanceAnalytics";
import { OperationRegister } from "./OperationRegister";
export function ProjectFinanceExtension({ project }) {
  const { hasPermission: has } = useAuth();
  const [filters, setFilters] = useState({ ...presetRange(), currency: "" });
  const overview = has("finances.project.view");
  const expenses = has("expenses.project.view");
  return (
    <section className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <FinancePeriod
          filters={filters}
          onChange={(patch) => setFilters((old) => ({ ...old, ...patch }))}
        />
        <CurrencyFilter
          value={filters.currency}
          onChange={(currency) => setFilters((old) => ({ ...old, currency }))}
        />
      </div>
      {validDate(filters.date_from) &&
      validDate(filters.date_to) &&
      filters.date_from <= filters.date_to ? (
        <FinanceAnalytics
          filters={filters}
          projectId={project.id}
          overview={overview}
          cashFlow={false}
          categories={expenses}
        />
      ) : (
        <p role="alert">Перевірте період</p>
      )}
      {has("payments.view") && (
        <OperationRegister
          kind="payments"
          projectId={project.id}
          readOnly={project.is_archived || Boolean(project.archived_at)}
        />
      )}
      {expenses && (
        <OperationRegister
          kind="expenses"
          projectId={project.id}
          readOnly={project.is_archived || Boolean(project.archived_at)}
        />
      )}
    </section>
  );
}
