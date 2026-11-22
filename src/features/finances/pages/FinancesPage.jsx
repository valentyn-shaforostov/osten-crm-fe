import { useState } from "react";
import { Navigate, NavLink, useParams } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { presetRange, validDate } from "@/features/reports/utils/reportFilters";
import { financeScope, financeTabs } from "../utils/finance";
import { OperationRegister } from "../components/OperationRegister";
import { FinanceAnalytics } from "../components/FinanceAnalytics";
import { FinancePeriod, CurrencyFilter } from "../components/FinanceShared";
import { ExpenseCategoriesDialog } from "../components/ExpenseCategoriesDialog";
export function FinancesPage() {
  const { user, hasPermission, isLoading } = useAuth();
  if (isLoading) return <p role="status">Завантаження…</p>;
  return <FinanceContent key={financeScope(user)} has={hasPermission} />;
}
function FinanceContent({ has }) {
  const { financeTab } = useParams();
  const tabs = financeTabs(has);
  const [filters, setFilters] = useState({ ...presetRange(), currency: "" });
  const [categories, setCategories] = useState(false);
  if (!tabs.length || (financeTab && !tabs.some(([key]) => key === financeTab)))
    return <Navigate to="/forbidden" replace />;
  if (!financeTab) return <Navigate to={`/finances/${tabs[0][0]}`} replace />;
  const allSources =
    has("payments.view") &&
    has("expenses.company.view") &&
    has("expenses.project.view");
  const valid =
    validDate(filters.date_from) &&
    validDate(filters.date_to) &&
    filters.date_from <= filters.date_to;
  return (
    <section className="space-y-5">
      <header>
        <h1 className="text-3xl font-extrabold">Фінанси</h1>
        <p className="mt-1 text-sm text-copy-muted">
          Надходження, витрати та підтверджені фінансові показники
        </p>
      </header>
      <nav
        aria-label="Розділи фінансів"
        className="flex gap-2 overflow-x-auto rounded-xl border border-outline bg-surface p-2"
      >
        {tabs.map(([key, label]) => (
          <NavLink
            key={key}
            className={({ isActive }) =>
              `shrink-0 rounded-lg px-4 py-2 text-sm font-bold ${isActive ? "bg-ink text-white" : ""}`
            }
            to={`/finances/${key}`}
          >
            {label}
          </NavLink>
        ))}
      </nav>
      {financeTab === "overview" ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <FinancePeriod
              filters={filters}
              onChange={(patch) => setFilters((x) => ({ ...x, ...patch }))}
            />
            <CurrencyFilter
              value={filters.currency}
              onChange={(currency) => setFilters((x) => ({ ...x, currency }))}
            />
          </div>
          {!allSources ? (
            <p role="alert">
              Для загальної фінансової аналітики потрібні права перегляду
              надходжень, витрат фірми та проєктів.
            </p>
          ) : valid ? (
            <FinanceAnalytics filters={filters} />
          ) : (
            <p role="alert">Перевірте період</p>
          )}
        </>
      ) : (
        <>
          {financeTab === "expenses" &&
            has("expense_categories.manage") &&
            has("expense_categories.view") && (
              <Button variant="outline" onClick={() => setCategories(true)}>
                Категорії витрат
              </Button>
            )}
          <OperationRegister key={financeTab} kind={financeTab} />
          {financeTab === "expenses" && (
            <section className="space-y-4">
              <h2 className="text-xl font-bold">Витрати за категоріями</h2>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <FinancePeriod
                  filters={filters}
                  onChange={(patch) => setFilters((x) => ({ ...x, ...patch }))}
                />
                <CurrencyFilter
                  value={filters.currency}
                  onChange={(currency) =>
                    setFilters((x) => ({ ...x, currency }))
                  }
                />
              </div>
              {valid ? (
                <FinanceAnalytics
                  filters={filters}
                  overview={false}
                  cashFlow={false}
                  categoryScope={
                    !has("expenses.company.view")
                      ? "project"
                      : !has("expenses.project.view")
                        ? "company"
                        : undefined
                  }
                />
              ) : (
                <p role="alert">Перевірте період</p>
              )}
            </section>
          )}
        </>
      )}
      {categories && (
        <ExpenseCategoriesDialog onClose={() => setCategories(false)} />
      )}
    </section>
  );
}
