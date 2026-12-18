import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { TablePagination } from "@/components/ui/table-pagination";
import { projectEmployeeLabel, projectStatusLabel } from "@/features/projects/utils/projectLabels";
import { advanceText, finalRow, financialNote, importPanel, issueText, linkClass, pageSize, rowStates, tagIssues, touch, transformationLabels } from "./model";
import { ImportResponsiveTable, Issues, Metrics, QueryState, StatusFilter } from "./shared";
import { CatalogNames, ClientReference, EmployeeName } from "./References";
import { formatDate } from "@/lib/api-data";
import { useProject } from "@/features/projects/hooks/useProjects";
import { useImportRead } from "./queries";

const previewFilters = {
  ready: "Готові до імпорту", needs_mapping: "Потребують уточнення", invalid: "Блокувальні помилки",
  imported: "Створені імпортом", already_imported: "Уже імпортовані",
  skipped: "Виключені", conflict: "Конфлікти", failed: "Помилки виконання",
};

export function Statistics({ statistics, already, projectSummary }) {
  return <div className="space-y-2">
    <Metrics entries={[
      ["Усього проєктів", statistics.total_rows], ["Готові до імпорту", statistics.ready_rows],
      ["Потребують уточнення", statistics.needs_mapping_rows], ["Заблоковані", statistics.invalid_rows],
      ["Виключені", statistics.skipped_rows], ["Уже імпортовані", already],
    ]} />
    <Metrics entries={[
      ["Зіставлено клієнтів (унікальні)", statistics.existing_clients],
      ["Без керівника", projectSummary?.withoutManager], ["Без ініціатора", projectSummary?.withoutInitiator],
      ["З неактивними співробітниками", projectSummary?.withInactive],
      ["Завершені", projectSummary && (projectSummary.statuses.completed || 0)],
      ["В роботі", projectSummary && (projectSummary.statuses.in_progress || 0)],
      ["В очікуванні", projectSummary && (projectSummary.statuses.suspended || 0)],
      ["Проєкти з невирішеними тегами", projectSummary?.unresolvedTags],
    ]} />
  </div>;
}

export function Preview({ id, params, setParams, editable, editRow, enabled, inventory }) {
  const filter = params.get("status");
  const localFilter = filter === "warnings" || filter === "unresolved-tags";
  const status = localFilter || Object.hasOwn(previewFilters, filter) ? filter : "";
  const page = Math.min(1000, Math.max(1, Number.parseInt(params.get("page"), 10) || 1));
  const [search, setSearch] = useState("");
  const [details, setDetails] = useState(null);
  const query = useImportRead(id, "preview", { page, page_size: pageSize, status: status || undefined }, enabled && !localFilter);
  const filtered = localFilter ? inventory.data?.filter((row) => filter === "warnings"
    ? row.warnings.length : row.status === "needs_mapping" && tagIssues(row).length) : undefined;
  const result = localFilter ? { ...inventory, data: filtered && {
    items: filtered.slice((page - 1) * pageSize, page * pageSize), total: filtered.length,
  } } : query;
  const { hash } = useLocation();
  useEffect(() => {
    if (result.data && /^#excel-row-[0-9]+$/.test(hash)) {
      document.getElementById(hash.slice(1))?.scrollIntoView?.({ block: "nearest" });
    }
  }, [hash, result.data]);

  function change(nextPage, nextStatus) {
    const next = new URLSearchParams(params);
    next.set("page", nextPage);
    if (nextStatus) next.set("status", nextStatus);
    else next.delete("status");
    setParams(next);
  }

  return <Card className={importPanel}>
    <h3 className="section-title">Перевірка проєктів</h3>
    <div className="flex flex-wrap gap-2" aria-label="Фільтри проєктів">
      {[["", "Усі проєкти"], ...Object.entries(previewFilters), ["warnings", "Попередження"], ["unresolved-tags", "Рядки з невирішеними тегами"]].map(([value, label]) => <Button className={touch}
        key={value} variant={status === value ? "default" : "outline"} aria-pressed={status === value}
        onClick={() => { setSearch(""); change(1, value); }}>{label}</Button>)}
    </div>
    <Input className={`${touch} sm:max-w-80`} aria-label="Пошук на сторінці рядків" placeholder="Пошук на цій сторінці"
      value={search} onChange={(event) => setSearch(event.target.value)} />
    <QueryState query={result}>{(data) => {
      const rows = data.items.filter((row) => [row.excel_row, row.external_id, row.draft.name, row.source_values["Клієнт"]]
        .some((value) => String(value ?? "").toLocaleLowerCase("uk").includes(search.trim().toLocaleLowerCase("uk"))));
      const headers = ["Назва проєкту", "Клієнт", "Керівник", "Ініціатор", "Статус проєкту", "Практика", "Теги", "Дата початку", "Стан імпорту", "Дії"];
      return <>
        <ImportResponsiveTable label="Попередній перегляд проєктів" headers={headers} rows={rows.map((row) => ({
          id: row.excel_row, cells: [
            row.draft.name || "Проєкт без назви", <ClientCell row={row} />, <Staff row={row} field="manager" />,
            <Staff row={row} field="initiator" />, projectStatusLabel(row.draft.status),
            <CatalogNames kind="practices" ids={row.draft.practice_id ? [row.draft.practice_id] : []} />,
            <CatalogNames kind="practiceTags" ids={row.draft.tag_ids || []} />,
            formatDate(row.draft.start_date), <RowIndicators row={row} />,
            <Button variant="outline" className={touch} onClick={() => setDetails(row)}>Деталі</Button>,
          ],
        }))} />
        <TablePagination page={page} pageSize={pageSize} total={data.total} onPage={(next) => change(next, status)} />
      </>;
    }}</QueryState>
    {details && <ProjectDetails row={details} onClose={() => setDetails(null)}
      edit={editable && !finalRow(details) ? () => { setDetails(null); editRow(details); } : undefined} />}
  </Card>;
}

function ClientCell({ row, resolve }) {
  const { draft } = row;
  if (!draft.client_id) return "Клієнта не зазначено";
  const automatic = row.transformations.some((code) => ["automatic_mapping_client", "automatic_mapping_imported_clients"].includes(code));
  return <ClientReference id={draft.client_id} fallback={automatic ? row.source_values["Клієнт"] : undefined}
    resolve={resolve || !automatic} />;
}

function Staff({ row, field, resolve }) {
  const { draft, source_values: source } = row;
  const automatic = row.transformations.includes(`automatic_mapping_${field}`);
  const inherited = field === "initiator" && row.transformations.includes("initiator_from_manager");
  const fallback = resolve ? undefined : inherited ? source["Керівник проєкту"]
    : automatic ? source[field === "manager" ? "Керівник проєкту" : "Ініціатор проєкту"] : undefined;
  return <><EmployeeName id={draft[`${field}_id`]} fallback={fallback} inactive={row.transformations.includes(`historical_${field}_inactive`)} />
    {inherited && <span className="block text-xs text-copy-muted">{transformationLabels.initiator_from_manager}</span>}</>;
}

function RowIndicators({ row }) {
  const errors = row.errors.length + (row.blocking_issues?.length || 0) + Number(Boolean(row.execution_error));
  return <div className="flex flex-wrap gap-1 text-xs">
    <span className={`rounded-full px-2 py-1 font-semibold ${errors ? "bg-red-50 text-danger" : row.status === "ready" ? "bg-lime-soft" : "bg-canvas-soft"}`}>{rowStates[row.status]}</span>
    {errors > 0 && <span className="rounded-full bg-red-50 px-2 py-1 text-danger">Помилки · {errors}</span>}
    {row.warnings.length > 0 && <span className="rounded-full bg-amber-50 px-2 py-1 text-amber-900">Попередження · {row.warnings.length}</span>}
  </div>;
}

function ProjectDetails({ row, onClose, edit }) {
  const { draft, source_values: source } = row;
  const blocking = [...row.errors, ...(row.blocking_issues || []), ...(row.execution_error ? [{ code: row.execution_error }] : [])];
  const info = row.transformations.map((code) => transformationLabels[code]).filter(Boolean);
  const entries = [
    ["Зовнішній ID", row.external_id], ["Рядок Excel", row.excel_row],
    ["Клієнт", <ClientCell row={row} resolve />], ["Керівник", <Staff row={row} field="manager" resolve />],
    ["Ініціатор", <Staff row={row} field="initiator" resolve />], ["Статус", projectStatusLabel(draft.status)],
    ["Дата початку", formatDate(draft.start_date)], ["Дата завершення", formatDate(draft.end_date)],
    ["Практика", <CatalogNames kind="practices" ids={draft.practice_id ? [draft.practice_id] : []} fallback={row.transformations.includes("automatic_mapping_practice") ? source["Практика"] : undefined} />],
    ["Теги", <CatalogNames kind="practiceTags" ids={draft.tag_ids || []} fallback={row.transformations.includes("automatic_mapping_tag") ? source["Теги"] : undefined} />],
    ["Стадія", draft.stage_id ? <CatalogNames kind="stages" ids={[draft.stage_id]} /> : "Стадію не визначено"], ["Опис", draft.description],
    ["Передплата", <span className={Number(draft.advance) < 0 ? "font-bold text-danger" : ""}>{advanceText(draft.advance, draft.advance_currency || "UAH")}</span>],
  ];
  return <Modal open title={draft.name || "Деталі проєкту"} onClose={onClose}>
    <div className="space-y-4 break-words">
      <RowIndicators row={row} />
      <dl className="grid gap-3 sm:grid-cols-2">{entries.map(([label, value]) => <div key={label} className="min-w-0">
        <dt className="text-xs font-semibold text-copy-muted">{label}</dt><dd className="whitespace-pre-wrap [overflow-wrap:anywhere] text-sm">{value ?? "—"}</dd>
      </div>)}</dl>
      {blocking.length > 0 && <section className="rounded-lg bg-red-50 p-3 text-sm text-danger"><h4 className="font-semibold">Блокувальні помилки</h4><Issues items={blocking} /></section>}
      {row.warnings.length > 0 && <section className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900"><h4 className="font-semibold">Попередження</h4><Issues items={row.warnings} /></section>}
      {info.length > 0 && <section className="rounded-lg bg-canvas-soft p-3 text-sm"><h4 className="font-semibold">Інформація</h4>
        <ul className="space-y-1">{info.map((label) => <li key={label}>{label}</li>)}</ul></section>}
      <p className="text-sm text-copy-muted">{financialNote}</p>
      <details className="text-sm"><summary className="cursor-pointer font-semibold">Вихідні значення Excel</summary><dl className="mt-2 space-y-2">
        {Object.entries(source).map(([key, value]) => <div key={key}><dt className="font-medium">{key}</dt><dd className="whitespace-pre-wrap [overflow-wrap:anywhere]">{value == null ? "—" : String(value)}</dd></div>)}
      </dl></details>
      <div className="flex flex-wrap gap-2">
        {edit && <Button className={touch} onClick={edit}>Редагувати</Button>}
      </div>
    </div>
  </Modal>;
}

export function Report({ id, canViewProject, canPrepare, enabled }) {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const params = { page, page_size: pageSize, status: status || undefined };
  const query = useImportRead(id, "report", params, enabled);
  const conflicts = useImportRead(id, "report", { page: 1, page_size: 1, status: "conflict" }, enabled);
  // Both endpoints order by excel_row. Match by key, even if their snapshots differ.
  const preview = useImportRead(id, "preview", params, enabled && canPrepare);
  const names = new Map((canPrepare ? preview.data?.items || [] : []).map((row) => [row.excel_row, row.draft.name || row.source_values["Назва"]]));
  return <Card className={importPanel}>
    <h3 className="section-title">Звіт про імпорт</h3>
    <QueryState query={query}>{({ progress, items, total }) => <>
      <Metrics entries={[
        ["Усього рядків", progress.total_rows], ["Створено", progress.created], ["Вже існували", progress.already_imported],
        ["Пропущено", progress.skipped], ["Конфлікти", conflicts.data?.total],
        ["Помилки", conflicts.data ? Math.max(0, progress.errors - conflicts.data.total) : undefined],
      ]} />
      {conflicts.isError && <QueryState query={conflicts}>{() => null}</QueryState>}
      {canPrepare && preview.isError && <QueryState query={preview}>{() => null}</QueryState>}
      <StatusFilter value={status} onChange={(value) => { setStatus(value); setPage(1); }} />
      <ImportResponsiveTable label="Таблиця результатів імпорту" headers={["Рядок Excel", "Зовнішній ID", "Назва", "Результат", "Дані проєкту", "Помилки й попередження", "Проєкт"]}
        rows={items.map((row) => ({ id: row.excel_row, cells: [
          row.excel_row, row.external_id, names.get(row.excel_row), rowStates[row.status], canViewProject && row.project_id ? <ReportProject id={row.project_id} /> : null,
          <div className="space-y-1">
            {row.error_code && <p className="text-danger">{issueText(row.error_code)}</p>}
            <Issues items={finalRow(row) ? row.warnings || [] : row.issues} />
          </div>,
          canViewProject && row.project_id && ["imported", "already_imported"].includes(row.status)
            ? <Link className={linkClass} to={`/projects/${encodeURIComponent(row.project_id)}`}>Відкрити проєкт</Link> : null,
        ] }))} />
      <TablePagination page={page} pageSize={pageSize} total={total} onPage={setPage} />
    </>}</QueryState>
  </Card>;
}

function ReportProject({ id }) {
  const query = useProject(id);
  if (!query.data) return null;
  const project = query.data;
  return <ul className="space-y-1">
    <li>{projectStatusLabel(project.status)}</li>
    <li>Клієнт · {project.client?.name || "Клієнта не зазначено"}</li>
    <li>Керівник · {projectEmployeeLabel(project.manager)}</li>
    <li>Ініціатор · {projectEmployeeLabel(project.initiator)}</li>
    <li>Теги · {project.tags?.map((tag) => tag.name).join(", ") || "—"}</li>
    <li>Дата завершення · {formatDate(project.end_date)}</li>
  </ul>;
}
