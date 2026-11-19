import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { reportError } from "../utils/reportFormatting";
const entryWidths = { work_date: 112, user: 160, client: 200, project: 220, task: 210, activity: 210, description: 280, started_at: 112, ended_at: 112, duration_hours: 104 };
export function ReportEmptyState() {
  return (
    <div className="p-8 text-center text-sm">
      <p className="font-semibold">За вибраний період даних немає</p>
      <p className="mt-2 text-copy-muted">
        Спробуйте змінити період або параметри фільтрації
      </p>
    </div>
  );
}
export function ReportState({ query, children }) {
  const content = useRef(null);
  const [height, setHeight] = useState(0);
  const loading = query.isPending || query.isFetching;

  useEffect(() => {
    if (loading || query.isError) return;
    const node = content.current;
    if (!node) return;
    const measure = () => {
      const next = Math.ceil(node.getBoundingClientRect().height);
      if (next > 0) setHeight((current) => (current === next ? current : next));
    };
    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(measure);
    observer?.observe(node);
    const timer = setTimeout(measure, 0);
    return () => {
      clearTimeout(timer);
      observer?.disconnect();
    };
  }, [loading, query.isError]);

  return (
    <div
      ref={content}
      className="min-w-0 space-y-4"
      style={loading && height ? { minHeight: height } : undefined}
      aria-busy={loading}
    >
      {loading ? (
        <div
          role="status"
          aria-label="Завантаження звіту"
          className="space-y-3 p-4"
        >
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-14 animate-pulse rounded-xl bg-canvas-soft"
            />
          ))}
        </div>
      ) : query.isError ? (
        <div role="alert" className="space-y-3 p-6">
          <h2 className="font-bold">Не вдалося завантажити звіт</h2>
          <p className="text-sm text-copy-muted">{reportError(query.error)}</p>
          <Button variant="outline" onClick={() => query.refetch()}>
            Спробувати ще раз
          </Button>
        </div>
      ) : (
        children
      )}
    </div>
  );
}
export function ReportTable({
  title,
  rows = [],
  columns,
  rowKey,
  pagination,
  filters,
  onChange,
  footer,
  compact = false,
}) {
  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-outline bg-surface">
      <h2 className="p-4 text-base font-bold">{title}</h2>
      {rows.length ? (
        <div
          className="overflow-x-auto"
          role="region"
          aria-label={title}
          tabIndex={0}
        >
          <table aria-label={title} className={compact ? "w-full min-w-[1720px] table-fixed text-left text-xs leading-5" : "w-full text-left text-sm"}>
            {compact && <colgroup>{columns.map((c) => <col key={c.key} style={{ width: entryWidths[c.key] }} />)}</colgroup>}
            <thead className="bg-canvas-soft text-xs text-copy-muted">
              <tr>
                {columns.map((c) => (
                  <th
                    key={c.key}
                    scope="col"
                    className={compact ? `${c.key === "duration_hours" ? "whitespace-normal" : "whitespace-nowrap"} px-3 py-2 text-left align-middle` : "whitespace-nowrap p-3"}
                    aria-sort={
                      c.sort && filters?.sort_by === c.sort
                        ? filters.sort_order === "desc"
                          ? "descending"
                          : "ascending"
                        : undefined
                    }
                  >
                    {c.sort && onChange ? (
                      <button
                        type="button"
                        className="rounded py-1 text-left font-semibold underline-offset-4 hover:underline"
                        onClick={() =>
                          onChange({
                            sort_by: c.sort,
                            sort_order:
                              filters.sort_by === c.sort &&
                              filters.sort_order !== "desc"
                                ? "desc"
                                : "asc",
                          })
                        }
                      >
                        {c.label}{" "}
                        {filters.sort_by === c.sort
                          ? filters.sort_order === "desc"
                            ? "↓"
                            : "↑"
                          : "↕"}
                      </button>
                    ) : (
                      c.label
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr
                  key={rowKey(row, index)}
                  className="border-t border-outline"
                >
                  {columns.map((c) => (
                    <td key={c.key} className={compact ? `px-3 py-2 text-left align-middle ${["work_date", "started_at", "ended_at", "duration_hours"].includes(c.key) ? "whitespace-nowrap tabular-nums" : "whitespace-normal [overflow-wrap:anywhere] [&_button]:max-w-full [&_button]:text-left"}` : "min-w-32 p-3 align-top"}>
                      {c.render ? c.render(row) : (row[c.key] ?? "—")}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            {footer && (
              <tfoot>
                <tr>
                  <td
                    colSpan={columns.length}
                    className="border-t border-outline p-4 font-bold"
                  >
                    {footer}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      ) : (
        <>
          <ReportEmptyState />
          {footer && <p className="p-4 font-bold">{footer}</p>}
        </>
      )}
      {pagination && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline p-4 text-sm">
          <p>
            Сторінка {pagination.page} · Усього записів: {pagination.total}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2">
              Рядків
              <Select
                className="h-9 w-20 px-2"
                value={filters.page_size}
                onChange={(e) =>
                  onChange({ page_size: Number(e.target.value) })
                }
              >
                {[...new Set([25, 50, 100, filters.page_size])]
                  .sort((a, b) => a - b)
                  .map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
              </Select>
            </label>
            <Button
              variant="outline"
              disabled={pagination.page <= 1}
              onClick={() => onChange({ page: pagination.page - 1 }, false)}
            >
              Назад
            </Button>
            <Button
              variant="outline"
              disabled={
                pagination.page * pagination.page_size >= pagination.total
              }
              onClick={() => onChange({ page: pagination.page + 1 }, false)}
            >
              Далі
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
export function ReportSummary({ items }) {
  return (
    <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {items.map(([label, value]) => (
        <div
          key={label}
          className="rounded-2xl border border-outline bg-surface p-4"
        >
          <dt className="text-xs text-copy-muted">{label}</dt>
          <dd className="mt-2 text-xl font-bold">{value ?? "Немає даних"}</dd>
        </div>
      ))}
    </dl>
  );
}
