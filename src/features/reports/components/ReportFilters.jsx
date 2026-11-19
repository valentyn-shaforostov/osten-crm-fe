import { ChevronLeft, ChevronRight, LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/api/client";
import { listResult } from "@/lib/api-data";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { Select } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { PROJECT_STATUSES } from "@/features/projects/utils/projectLabels";
import { EVENT_STATUSES } from "@/features/events/utils/eventLabels";
import { LEAD_STATUSES } from "@/features/leads/utils/leadFormatters";
import { PAYMENT_STATUSES } from "@/features/invoices/utils/invoiceLabels";
import { reportKeys } from "../hooks/useReports";
import { reportScope } from "../utils/reportFilters";
import { reportError } from "../utils/reportFormatting";

import { leadSources } from "../utils/reportLabels";
const definitions = {
  time: [
    ["project_id", "Проєкт", "projects"],
    ["client_id", "Клієнт", "clients"],
    ["user_id", "Співробітник", "users"],
  ],
  employees: [
    ["user_id", "Співробітник", "users"],
    ["project_id", "Проєкт", "projects"],
  ],
  projects: [
    ["project_id", "Проєкт", "projects"],
    ["client_id", "Клієнт", "clients"],
    ["manager_user_id", "Керівник", "users"],
  ],
  events: [
    ["project_id", "Проєкт", "projects"],
    ["responsible_user_id", "Відповідальний", "users"],
  ],
  leads: [["responsible_user_id", "Відповідальний", "users"]],
  finances: [
    ["project_id", "Проєкт", "projects"],
    ["client_id", "Клієнт", "clients"],
  ],
};
function Lookup({ label, resource, value, onChange, scope }) {
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [page, setPage] = useState(1);
  useEffect(() => {
    const id = setTimeout(() => {
      setDebounced(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [search]);
  const query = useQuery({
    queryKey: reportKeys.report(scope, `lookup/${resource}`, {
      search: debounced,
      page,
    }),
    queryFn: async ({ signal }) =>
      listResult(
        await apiClient.get(`/${resource}`, {
          params: { search: debounced || undefined, page, page_size: 20 },
          signal,
        }),
        resource,
      ),
    retry: false,
  });
  const items =
    query.isError || query.isFetching ? [] : query.data?.items || [];
  return (
    <div className="min-w-0 space-y-1">
      <label className="block text-xs font-semibold">
        {label}
        <Input
          className="mt-1 h-9"
          aria-label={`Пошук: ${label}`}
          placeholder="Пошук за назвою"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </label>
      <div className="flex items-center gap-1">
        <div className="relative min-w-0 flex-1">
          <Select
            className="h-10 min-w-0 pr-12"
            aria-busy={query.isFetching}
            aria-label={label}
            value={value || ""}
            onChange={(e) => onChange(e.target.value)}
          >
            <option value="">Усі</option>
            {value && !items.some((x) => x.id === value) && (
              <option value={value}>Обрано зі збережених фільтрів</option>
            )}
            {items.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name ||
                  [x.first_name, x.last_name].filter(Boolean).join(" ") ||
                  "Без назви"}
              </option>
            ))}
          </Select>
          {query.isFetching && (
            <span
              role="status"
              aria-label={`Завантаження: ${label}`}
              className="pointer-events-none absolute right-8 top-1/2 -translate-y-1/2 text-copy-muted"
            >
              <LoaderCircle
                className="size-3.5 animate-spin"
                aria-hidden="true"
              />
            </span>
          )}
        </div>
        {(page > 1 || query.data?.total > 20) && (
          <div className="flex shrink-0 gap-1">
            <Button
              size="icon"
              className="size-8"
              variant="ghost"
              aria-label={`${label}: попередні варіанти`}
              disabled={page <= 1 || query.isFetching}
              onClick={() => setPage((p) => p - 1)}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              size="icon"
              className="size-8"
              variant="ghost"
              aria-label={`${label}: наступні варіанти`}
              disabled={
                page * 20 >= (query.data?.total || 0) || query.isFetching
              }
              onClick={() => setPage((p) => p + 1)}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        )}
      </div>
      {query.isError && (
        <p role="alert" className="text-xs text-danger">
          {reportError(query.error)}
        </p>
      )}
    </div>
  );
}
function CatalogFilter({
  resource,
  label,
  value,
  onChange,
  scope,
  code = false,
}) {
  const query = useQuery({
    queryKey: reportKeys.report(scope, `catalog/${resource}`, {}),
    queryFn: async ({ signal }) =>
      listResult(await apiClient.get(`/${resource}`, { signal }), resource),
    retry: false,
  });
  const items =
    query.isError || query.isFetching ? [] : query.data?.items || [];
  return (
    <label className="text-xs font-semibold">
      {label}
      <Select
        className="mt-1 h-10"
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">Усі</option>
        {value && !items.some((x) => (code ? x.code : x.id) === value) && (
          <option value={value}>Обрано зі збережених фільтрів</option>
        )}
        {items.map((x) => (
          <option key={x.id} value={code ? x.code : x.id}>
            {x.name}
          </option>
        ))}
      </Select>
      {query.isError && (
        <span role="alert" className="text-danger">
          {reportError(query.error)}
        </span>
      )}
    </label>
  );
}
export function ReportFilters({ type, filters, onChange, detail = false }) {
  const { hasPermission: has, user } = useAuth();
  const scope = reportScope(user);
  const own = type === "time" && !has("reports.time.view_all");
  let fields = definitions[type] || [];
  if (detail)
    fields =
      type === "employees"
        ? fields.filter((x) => x[0] === "project_id")
        : [["user_id", "Співробітник", "users"]];
  const enumFilter = (key, label, options) => (
    <label key={key} className="text-xs font-semibold">
      {label}
      <Select
        className="mt-1 h-10"
        value={filters[key] || ""}
        onChange={(e) => onChange({ [key]: e.target.value })}
      >
        <option value="">Усі</option>
        {Object.entries(options).map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </Select>
    </label>
  );
  return (
    <div className="grid items-start gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {fields
        .filter(
          ([key, , resource]) =>
            has(`${resource}.view`) && !(own && key === "user_id"),
        )
        .map(([key, label, resource]) => (
          <Lookup
            key={key}
            label={label}
            resource={resource}
            value={filters[key]}
            onChange={(value) => onChange({ [key]: value })}
            scope={scope}
          />
        ))}
      {!detail && (
        <>
          {type === "time" &&
            enumFilter("billable", "Оплачуваність проєкту", {
              true: "Оплачуваний",
              false: "Неоплачуваний",
            })}
          {type === "projects" &&
            enumFilter("status", "Статус", PROJECT_STATUSES)}
          {type === "events" && (
            <>
              {enumFilter("status", "Статус", EVENT_STATUSES)}
              {(has("events.view") || has("events.view_all")) && (
                <CatalogFilter
                  scope={scope}
                  resource="event-types"
                  label="Тип події"
                  value={filters.event_type}
                  onChange={(value) => onChange({ event_type: value })}
                />
              )}
            </>
          )}
          {type === "leads" && (
            <>
              {enumFilter(
                "source",
                "Джерело звернення",
                Object.fromEntries(
                  [
                    "landing",
                    "phone",
                    "referral",
                    "social",
                    "email",
                    "other",
                  ].map((x) => [x, leadSources[x]]),
                ),
              )}
              {enumFilter("status_group", "Група статусу", LEAD_STATUSES)}
              {has("leads.view") && (
                <CatalogFilter
                  scope={scope}
                  resource="lead-stages"
                  label="Стадія"
                  code
                  value={filters.stage}
                  onChange={(value) => onChange({ stage: value })}
                />
              )}
            </>
          )}
          {type === "finances" &&
            enumFilter("payment_status", "Статус оплати", PAYMENT_STATUSES)}
        </>
      )}
      {Object.entries(filters)
        .filter(
          ([key, value]) => value && ["task_id", "activity_id"].includes(key),
        )
        .map(([key]) => (
          <Button
            key={key}
            variant="outline"
            onClick={() => onChange({ [key]: "" })}
          >
            Скинути {key === "task_id" ? "завдання" : "активність"}
          </Button>
        ))}
    </div>
  );
}
