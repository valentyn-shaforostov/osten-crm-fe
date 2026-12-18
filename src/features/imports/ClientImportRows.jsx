import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { TablePagination } from "@/components/ui/table-pagination";
import { CLIENT_TYPES } from "@/features/clients/constants/clientTypes";
import { readImportPages } from "./api";
import { finalRow, linkClass, pageSize, touch } from "./model";
import { useImportRead } from "./queries";
import { clientActions, clientRowIssues, clientRowStates, rowResponsible } from "./clientModel";
import { ImportResponsiveTable, Issues, QueryState } from "./shared";

const filters = {
  "": "Усі", ready: "Готові", new: "Нові клієнти", existing: "Наявні клієнти",
  exceptions: "Потребують уточнення", duplicates: "Потенційні дублікати", errors: "Помилки",
  already_imported: "Уже імпортовані", imported: "Імпортовані в цій партії", skipped: "Виключені",
};

const filterViews = {
  new: { statuses: ["ready"], match: (row) => row.draft.action === "create" },
  existing: { statuses: ["ready"], match: (row) => row.draft.action === "link" },
  already_imported: {
    statuses: ["ready", "already_imported"],
    match: (row) => row.status === "already_imported" || row.draft.action === "already_imported",
  },
  exceptions: { statuses: ["needs_mapping", "invalid", "conflict"] },
  duplicates: { statuses: [undefined], match: (row) => row.draft.duplicate_rows?.length > 0 },
  errors: { statuses: ["invalid", "failed", "conflict"] },
};

export function ClientImportPreview({ id, revision, filter, onFilter, onOpen }) {
  const [page, setPage] = useState(1);
  const view = filterViews[filter];
  const ordinary = useImportRead(id, "preview", { page, page_size: pageSize, status: clientRowStates[filter] ? filter : undefined }, !view, revision);
  const combined = useQuery({
    queryKey: ["imports", id, "preview-filter", filter, revision], enabled: Boolean(view), retry: false,
    queryFn: async ({ signal }) => {
      const batches = await Promise.all(view.statuses.map((status) => readImportPages(id, "preview", { status }, signal)));
      return batches.flat().filter(view.match ?? (() => true)).sort((a, b) => a.excel_row - b.excel_row);
    },
  });
  return <>
    <Select className={`${touch} sm:max-w-80`} aria-label="Фільтр попереднього перегляду" value={filter} onChange={(event) => onFilter(event.target.value)}>
      {Object.entries(filters).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </Select>
    <QueryState query={view ? combined : ordinary}>{(data) => {
      const total = view ? data.length : data.total;
      const current = view ? Math.min(page, Math.max(1, Math.ceil(total / pageSize))) : page;
      const rows = view ? data.slice((current - 1) * pageSize, current * pageSize) : data.items;
      return <>
        <ImportResponsiveTable label="Попередній перегляд клієнтів"
          headers={["Рядок Excel", "ПІБ / Найменування", "Тип клієнта", "РНОКПП / ЄДРПОУ", "Відповідальний", "Email", "Телефон", "Стан імпорту", "Запланована дія", "Дії"]}
          rows={rows.map((row) => {
            const { draft, status, excel_row } = row;
            const { profile } = draft;
            const issues = clientRowIssues(row);
            return { id: excel_row, cells: [excel_row, profile.name, CLIENT_TYPES[profile.client_type], profile.tax_code,
              rowResponsible(row), profile.email, profile.phone, clientRowStates[status],
              finalRow(row) ? "—" : clientActions[draft.action],
              <Button className={touch} variant="outline" onClick={() => onOpen(row)}>Деталі{issues.length ? ` · ${issues.length}` : ""}</Button>,
            ] };
          })} />
        <TablePagination page={current} pageSize={pageSize} total={total} onPage={setPage} />
      </>;
    }}</QueryState>
  </>;
}

export function ClientImportReport({ id }) {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const report = useImportRead(id, "report", { page, page_size: pageSize, status: status || undefined });
  const preview = useQuery({
    queryKey: ["imports", id, "report-profiles"], retry: false,
    queryFn: async ({ signal }) => new Map((await readImportPages(id, "preview", {}, signal)).map((row) => [row.excel_row, row])),
  });
  return <>
    <Select className={`${touch} sm:max-w-80`} aria-label="Стан результату" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
      <option value="">Усі результати</option>
      {Object.entries(clientRowStates).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </Select>
    <QueryState query={report}>{(data) => <>
      <ImportResponsiveTable label="Звіт імпорту клієнтів" headers={["Рядок Excel", "ПІБ / Найменування", "Тип клієнта", "Результат", "Картка клієнта", "Причина"]}
        rows={data.items.map((outcome) => {
          const draft = preview.data?.get(outcome.excel_row)?.draft;
          const issues = outcome.issues.length ? outcome.issues : outcome.error_code ? [{ code: outcome.error_code }] : [];
          return { id: outcome.excel_row, cells: [
            outcome.excel_row, draft?.profile.name, CLIENT_TYPES[draft?.profile.client_type],
            <span>{clientRowStates[outcome.status]}{draft?.merge_row && <span className="block text-xs">Спільна картка з рядком {draft.merge_row}</span>}</span>,
            outcome.client_id && <div className="space-y-1"><Link to={`/clients/${outcome.client_id}`} className={linkClass}>Відкрити картку клієнта</Link><p className="break-all text-xs">{outcome.client_id}</p></div>,
            <Issues items={issues} />,
          ] };
        })} />
      <TablePagination page={data.page} pageSize={data.page_size} total={data.total} onPage={setPage} />
    </>}</QueryState>
  </>;
}
