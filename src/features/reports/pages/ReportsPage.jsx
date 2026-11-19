import { useId, useState } from "react";
import { ChevronDown, RotateCcw, SlidersHorizontal } from "lucide-react";
import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import {
  Navigate,
  NavLink,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/hooks/useAuth";
import {
  allowedTabs,
  apiFilters,
  readFilters,
  reportScope,
  reportUrl,
  validateRange,
} from "../utils/reportFilters";
import { ReportDateRange } from "../components/ReportDateRange";
import { ReportFilters } from "../components/ReportFilters";
import { ReportExportMenu } from "../components/ReportExportMenu";
import { TimeReportPage } from "./TimeReportPage";
import { AggregateReportPage } from "./AggregateReportPage";
import { ReportDetailPage } from "./ReportDetailPage";
export function ReportsPage() {
  const { user, hasPermission: has, isLoading } = useAuth();
  if (isLoading)
    return (
      <div
        role="status"
        className="h-40 animate-pulse rounded-2xl bg-surface"
        aria-label="Завантаження доступу до звітів"
      />
    );
  return <ReportsContent key={reportScope(user)} user={user} has={has} />;
}
function ReportsContent({ user, has }) {
  const { reportType: type, reportId: id } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filtersId = useId();
  const client = useQueryClient();
  const queryKey = ["reports", reportScope(user)];
  const fetching = useIsFetching({ queryKey });
  const tabs = allowedTabs(has);
  const filters = readFilters(
    params,
    id ? `${type}/${id}` : type || tabs[0]?.[0] || "time",
  );
  const activeFilterCount = Object.entries(filters).filter(
    ([key, value]) =>
      ![
        "date_from",
        "date_to",
        "page",
        "page_size",
        "sort_by",
        "sort_order",
      ].includes(key) &&
      value !== "" &&
      value != null,
  ).length;
  const rangeError = validateRange(filters);
  const own = type === "time" && !has("reports.time.view_all");
  const forbidden =
    !tabs.some(([key]) => key === type) ||
    (id && !["employees", "projects"].includes(type)) ||
    (own && filters.user_id && filters.user_id !== user.id);
  const change = (patch, reset = true) => {
    const next = { ...filters, ...patch, ...(reset ? { page: 1 } : {}) };
    setParams(
      new URLSearchParams({
        ...apiFilters(
          type === "time" ? "time/entries" : id ? `${type}/${id}` : type,
          next,
        ),
        date_from: next.date_from,
        date_to: next.date_to,
      }),
    );
  };
  if (!tabs.length) return <Navigate to="/forbidden" replace />;
  if (!type) return <Navigate to={reportUrl(tabs[0][0], filters)} replace />;
  if (forbidden) return <Navigate to="/forbidden" replace />;
  return (
    <section className="min-w-0 space-y-5">
      <header>
        <h1 className="text-3xl font-extrabold tracking-tight">Звіти</h1>
        <p className="mt-1 text-sm text-copy-muted">
          Робочий час, результати роботи та показники юридичної практики
        </p>
      </header>
      <nav
        aria-label="Види звітів"
        className="flex max-w-full gap-1 overflow-x-auto rounded-2xl border border-outline bg-surface p-1.5"
      >
        {tabs.map(([key, label]) => (
          <NavLink
            key={key}
            to={reportUrl(key, filters)}
            aria-current={type === key ? "page" : undefined}
            className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-semibold ${type === key ? "bg-ink text-white" : "text-copy-muted hover:bg-canvas-soft"}`}
          >
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="space-y-3 rounded-xl border border-outline bg-surface p-3">
        <div className="flex flex-wrap items-center gap-2">
          <ReportDateRange compact filters={filters} onChange={change} />
          <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
            <Button
              size="sm"
              variant="outline"
              aria-expanded={filtersOpen}
              aria-controls={filtersId}
              onClick={() => setFiltersOpen((value) => !value)}
            >
              <SlidersHorizontal className="size-4" />
              Фільтри
              <span
                aria-hidden={activeFilterCount === 0}
                className={`min-w-5 rounded bg-lime-soft px-1.5 text-center text-xs text-ink ${activeFilterCount === 0 ? "invisible" : ""}`}
              >
                {activeFilterCount}
              </span>
              <ChevronDown
                className={`size-3.5 transition-transform ${filtersOpen ? "rotate-180" : ""}`}
              />
            </Button>
            <Button
              size="sm"
              className="min-w-28"
              disabled={Boolean(fetching) || Boolean(rangeError)}
              variant="outline"
              onClick={() =>
                client.invalidateQueries({ queryKey, refetchType: "active" })
              }
            >
              {fetching ? "Оновлення…" : "Оновити"}
            </Button>
            <Button
              size="icon"
              className="size-9"
              disabled={activeFilterCount === 0}
              aria-label="Скинути фільтри"
              title="Скинути фільтри"
              variant="ghost"
              onClick={() =>
                setParams(
                  new URLSearchParams({
                    date_from: filters.date_from,
                    date_to: filters.date_to,
                  }),
                )
              }
            >
              <RotateCcw className="size-4" />
            </Button>
            {has("reports.export_internal") && (
              <ReportExportMenu
                compact
                key={params.toString()}
                path={type}
                filters={{
                  ...filters,
                  ...(id
                    ? { [type === "employees" ? "user_id" : "project_id"]: id }
                    : {}),
                  view: "detailed",
                }}
                disabled={Boolean(rangeError)}
              />
            )}
            {id && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate(reportUrl(type, filters))}
              >
                До списку
              </Button>
            )}
          </div>
        </div>
        <div id={filtersId} hidden={!filtersOpen}>
          {filtersOpen && (
            <div className="border-t border-outline pt-3">
              <ReportFilters
                key={`${type}:${id || "list"}`}
                type={type}
                detail={Boolean(id)}
                filters={filters}
                onChange={change}
              />
            </div>
          )}
        </div>
        {rangeError && (
          <p role="alert" className="text-sm text-danger">
            {rangeError}
          </p>
        )}
      </div>
      {!rangeError &&
        (id ? (
          <ReportDetailPage
            key={`${type}/${id}`}
            type={type}
            id={id}
            filters={filters}
          />
        ) : type === "time" ? (
          <TimeReportPage
            filters={filters}
            onChange={change}
            canViewAll={!own}
          />
        ) : (
          <AggregateReportPage
            key={type}
            type={type}
            filters={filters}
            onChange={change}
            onDetail={(value) =>
              navigate(
                `/reports/${type}/${value}?${new URLSearchParams(apiFilters(`${type}/${value}`, filters))}`,
              )
            }
          />
        ))}
    </section>
  );
}
