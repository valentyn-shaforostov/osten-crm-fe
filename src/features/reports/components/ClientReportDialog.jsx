import { useEffect, useRef, useState } from "react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { ReportDateRange } from "./ReportDateRange";
import { ReportExportMenu } from "./ReportExportMenu";
import { ReportState, ReportTable } from "./ReportTable";
import { useReport } from "../hooks/useReports";
import { validateRange } from "../utils/reportFilters";
import { hours, reportDate, reportDateTime } from "../utils/reportFormatting";
export function ClientReportDialog({ project, period, onClose }) {
  const [filters, setFilters] = useState({
    date_from: period.date_from,
    date_to: period.date_to,
    include_employee_name: false,
  });
  const [preview, setPreview] = useState(false);
  const panel = useRef(null);
  const path = `projects/${encodeURIComponent(project.id)}/client-report`;
  const error = validateRange(filters);
  const query = useReport(path, filters, preview && !error);
  useEffect(() => {
    const previous = document.activeElement;
    const dialog = panel.current?.closest('[role="dialog"]');
    dialog?.querySelector("button")?.focus();
    const key = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key !== "Tab") return;
      const nodes = [
        ...dialog.querySelectorAll(
          'button:not(:disabled),input,select,[tabindex="0"]',
        ),
      ];
      const first = nodes[0];
      const last = nodes.at(-1);
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      }
      if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    dialog?.addEventListener("keydown", key);
    return () => {
      dialog?.removeEventListener("keydown", key);
      previous?.focus();
    };
  }, [onClose]);
  const change = (patch) => {
    setFilters((old) => ({ ...old, ...patch }));
    setPreview(false);
  };
  return (
    <Modal
      open
      title="Звіт для клієнта"
      onClose={onClose}
      className="min-w-0 max-w-[calc(100vw_-_2rem)] lg:max-w-5xl"
    >
      <div ref={panel} className="space-y-4">
        <p className="font-semibold">Проєкт: {project.name}</p>
        <ReportDateRange filters={filters} onChange={change} />
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={filters.include_employee_name}
            onChange={(e) =>
              change({ include_employee_name: e.target.checked })
            }
          />
          Включити ПІБ виконавців
        </label>
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <div className="flex flex-wrap items-start gap-2">
          <Button
            disabled={Boolean(error)}
            onClick={() => {
              setPreview(true);
              if (preview) query.refetch();
            }}
          >
            Попередній перегляд
          </Button>
          <ReportExportMenu
            key={JSON.stringify(filters)}
            path={path}
            filters={filters}
            disabled={Boolean(error)}
          />
          <Button variant="ghost" onClick={onClose}>
            Скасувати
          </Button>
        </div>
        {preview && !error && (
          <ReportState query={query}>
            {query.data && (
              <article className="space-y-4 rounded-xl border border-outline p-4">
                <h3 className="text-xl font-bold">
                  {query.data.organization.name}
                </h3>
                <p>Клієнт: {query.data.client.name}</p>
                <p>Проєкт: {query.data.project.name}</p>
                <p>
                  Період: {reportDate(query.data.period.date_from)} —{" "}
                  {reportDate(query.data.period.date_to)}
                </p>
                <p className="text-xs text-copy-muted">
                  Сформовано: {reportDateTime(query.data.generated_at)}
                </p>
                <ReportTable
                  title="Виконані роботи"
                  rows={query.data.items}
                  rowKey={(row, index) =>
                    `${row.date}:${row.description}:${index}`
                  }
                  columns={[
                    {
                      key: "date",
                      label: "Дата",
                      render: (x) => reportDate(x.date),
                    },
                    { key: "description", label: "Опис роботи" },
                    ...(filters.include_employee_name
                      ? [{ key: "employee_name", label: "Виконавець" }]
                      : []),
                    {
                      key: "duration_hours",
                      label: "Тривалість",
                      render: (x) => hours(x.duration_hours),
                    },
                  ]}
                  footer={`Усього: ${hours(query.data.totals.total_hours)}`}
                />
              </article>
            )}
          </ReportState>
        )}
      </div>
    </Modal>
  );
}
