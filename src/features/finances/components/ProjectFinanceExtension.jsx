import { useLayoutEffect, useRef, useState } from "react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { presetRange, validDate } from "@/features/reports/utils/reportFilters";
import { FinancePeriod, CurrencyFilter } from "./FinanceShared";
import { FinanceAnalytics } from "./FinanceAnalytics";
import { OperationRegister } from "./OperationRegister";
export function ProjectFinanceExtension({ project, invoicesEnabled, children }) {
  const { hasPermission: has } = useAuth();
  const [filters, setFilters] = useState({ ...presetRange(), currency: "" });
  const overview = has("finances.project.view");
  const expenses = has("expenses.project.view");
  const sections = [
    invoicesEnabled && ["invoices", "Рахунки"],
    has("payments.view") && ["payments", "Надходження"],
    expenses && ["expenses", "Витрати"],
  ].filter(Boolean);
  const [selected, setSelected] = useState(null);
  const active = sections.find(([key]) => key === selected)?.[0] ?? sections[0]?.[0];
  const contentRef = useRef(null);
  const navigationRef = useRef(null);
  const previousNavigationTop = useRef(null);
  const [contentMinHeight, setContentMinHeight] = useState(0);

  useLayoutEffect(() => {
    const previousTop = previousNavigationTop.current;
    if (previousTop === null) return;
    previousNavigationTop.current = null;
    const offset = navigationRef.current.getBoundingClientRect().top - previousTop;
    if (Math.abs(offset) > 0.5) {
      window.scrollBy({ top: offset, behavior: "instant" });
    }
  }, [active]);

  function selectSection(key) {
    if (key === active) return;
    previousNavigationTop.current = navigationRef.current.getBoundingClientRect().top;
    // Keep enough room below the viewport when the next list is shorter.
    const top = contentRef.current.getBoundingClientRect().top;
    setContentMinHeight(window.scrollY > 0 ? Math.max(0, Math.ceil(window.innerHeight - top)) : 0);
    setSelected(key);
  }

  const readOnly = project.is_archived || Boolean(project.archived_at);

  return (
    <section className="space-y-2">
      {sections.length > 0 && (
        <nav ref={navigationRef} aria-label="Фінанси проєкту" className="flex flex-wrap gap-1 border-b border-outline">
          {sections.map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-current={active === key ? "page" : undefined}
              className={`border-b-2 px-4 py-2 text-sm font-semibold ${active === key ? "border-ink text-ink" : "border-transparent text-copy-muted hover:text-ink"}`}
              onClick={() => selectSection(key)}
            >
              {label}
            </button>
          ))}
        </nav>
      )}
      {(overview || expenses) && (
        <section className="rounded-xl border border-outline bg-surface">
          <h2 className="px-2.5 py-1 text-xs font-semibold">
            Фінансовий огляд проєкту
          </h2>
          <div className="space-y-1.5 border-t border-outline p-2">
            <div className="project-finance-filters grid">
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
                compact
                cashFlow={false}
                categories={expenses}
              />
            ) : (
              <p role="alert">Перевірте період</p>
            )}
          </div>
        </section>
      )}
      <div ref={contentRef} className="[overflow-anchor:none]" style={{ minHeight: contentMinHeight }}>
        {active === "invoices" && children}
        {(active === "payments" || active === "expenses") && (
          <OperationRegister
            key={active}
            kind={active}
            projectId={project.id}
            readOnly={readOnly}
          />
        )}
      </div>
    </section>
  );
}
