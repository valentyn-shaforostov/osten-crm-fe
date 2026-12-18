import { useState } from "react";
import { CalendarDays, ListTodo } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Select } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { TablePagination } from "@/components/ui/table-pagination";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { TASK_PRIORITIES } from "@/features/tasks/utils/taskLabels";
import { plannedLabel } from "@/features/work/fields";
import { findPreviewRow, readImport } from "./api";
import { importError, importPanel, linkClass, pageSize, rowStates } from "./model";
import { useImportRead } from "./queries";
import { ImportResponsiveTable, Issues, QueryState, StatusFilter } from "./shared";
import { DirectoryPicker } from "./DirectoryPicker";
import { WorkRowEditor } from "./WorkRowEditor";
import { workDate, workEntityPath, workLinks, workStatuses, workTypes } from "./workModel";

function TypeLabel({ type }) {
  if (!workTypes[type]) return "Не визначено";
  const Icon = type === "task" ? ListTodo : CalendarDays;
  return <span className="inline-flex items-center gap-1"><Icon className="size-4" aria-hidden="true" />{workTypes[type]}</span>;
}

export function WorkRows({ id, report, exceptions, editable, onSave }) {
  const { hasPermission } = useAuth();
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [onlyExceptions, setOnlyExceptions] = useState(exceptions);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [viewError, setViewError] = useState("");
  const query = useImportRead(id, report ? "report" : "preview", {
    page, page_size: pageSize, entity_type: type || undefined, status: status || undefined, exceptions_only: onlyExceptions || undefined,
  });
  const resetPage = (fn) => (value) => { fn(value); setPage(1); };

  async function openOutcome(outcome, total) {
    setViewError("");
    try {
      const row = await findPreviewRow(id, outcome.excel_row, total);
      if (row) setSelected(row);
    } catch (error) {
      setViewError(importError(error));
    }
  }

  const headers = report
    ? ["Рядок Excel", "Тип", "Назва", "Статус", "Клієнт", "Проєкт", "Результат", "Помилки", "Дії"]
    : ["Рядок Excel", "Тип", "Назва", "Статус", "Пріоритет", "Клієнт", "Проєкт", "Виконавець", "Дата", "Розрахунковий час", "Стан імпорту", "Дії"];
  return <Card className={importPanel}>
    <h3 className="section-title">{report ? "Звіт імпорту" : "Попередній перегляд"}</h3>
    <div className="grid gap-2 sm:grid-cols-3">
      <Select aria-label="Тип запису" value={type} onChange={(event) => resetPage(setType)(event.target.value)}>
        <option value="">Усі типи</option><option value="task">Завдання</option><option value="event">Події</option>
      </Select>
      <StatusFilter value={status} onChange={resetPage(setStatus)} />
      <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={onlyExceptions} onChange={(event) => resetPage(setOnlyExceptions)(event.target.checked)} />Лише винятки</label>
    </div>
    {viewError && <p role="alert" className="text-sm text-danger">{viewError}</p>}
    <QueryState query={query}>{(data) => <>
      <ImportResponsiveTable label={report ? "Результати імпорту" : "Рядки з Excel"} headers={headers} rows={data.items.map((row) => {
        const draft = (report ? row.work : row.draft) || {};
        const source = row.source_values || {};
        const permissions = draft.entity_type === "task" ? "tasks.view" : "events.view";
        const path = (hasPermission(permissions) || hasPermission(`${permissions}_all`)) && workEntityPath(draft.entity_type, row.entity_id || draft.existing_id);
        const core = [row.excel_row, <TypeLabel type={draft.entity_type} />, draft.title || source["Назва"], workStatuses(draft.entity_type)[draft.status]];
        const client = <ImportedReference id={row.client_id || draft.client_id} kind="clients" source={source["Клієнт"]} />;
        const project = <ImportedReference id={row.project_id || draft.project_id} kind="projects" source={source["Проєкт"]} />;
        return { id: row.excel_row, cells: report ? [
          ...core, client, project, rowStates[row.status],
          <Issues items={row.issues?.length ? row.issues : row.error_code ? [{ code: row.error_code }] : []} />,
          <div className="flex flex-wrap items-center gap-2">
            {path && <Link className={linkClass} to={path}>{draft.entity_type === "task" ? "Відкрити завдання" : "Відкрити подію"}</Link>}
            <Button variant="outline" onClick={() => openOutcome(row, data.progress.total_rows)}>Деталі рядка</Button>
          </div>,
        ] : [
          ...core, TASK_PRIORITIES[draft.priority], client, project,
          draft.employee_id ? <>{source["Відп.виконавець"] || "Призначено"}{draft.employee_active === false && " · Неактивний"}</> : "Не призначено",
          workDate(draft), plannedLabel(draft.planned_minutes), rowStates[row.status],
          <Button variant="outline" onClick={() => setSelected(row)}>Деталі</Button>,
        ] };
      })} />
      <TablePagination page={page} pageSize={pageSize} total={data.total} onPage={setPage} />
    </>}</QueryState>
    {selected && <Modal open title={`Рядок Excel ${selected.excel_row}`} onClose={() => setSelected(null)}>
      <WorkRowEditor key={selected.excel_row} row={selected} editable={editable && selected.status !== "imported" && selected.status !== "already_imported"}
        onSave={async (override) => {
          const saved = await onSave("override", { override }, selected.excel_row);
          if (saved) setSelected(null);
          return saved;
        }} />
    </Modal>}
  </Card>;
}

function ImportedReference({ id, kind, source }) {
  const { hasPermission } = useAuth();
  if (!id) return source ? <span>{source} · Не зіставлено</span> : "Не зазначено";
  if (!hasPermission(`${kind}.view`)) return source || "Зіставлено";
  return <Link className={linkClass} to={`/${kind}/${id}`}>{source || id}</Link>;
}

export function WorkMappings({ id, disabled, onSave }) {
  const [field, setField] = useState("project");
  const [page, setPage] = useState(1);
  const query = useImportRead(id, "candidates", { field, page, page_size: pageSize });
  return <Card className={importPanel}>
    <h3 className="section-title">Зіставлення груп</h3>
    <Select aria-label="Поле зіставлення" value={field} onChange={(e) => { setField(e.target.value); setPage(1); }}>
      {Object.entries(workLinks).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </Select>
    <QueryState query={query}>{(data) => <>
      {!data.items.length && <p className="text-sm text-copy-muted">Груп для зіставлення немає.</p>}
      {data.items.map((group) => <MappingGroup key={group.group_id} group={group} id={id} disabled={disabled} onSave={onSave} />)}
      <TablePagination page={page} pageSize={pageSize} total={data.total} onPage={setPage} />
    </>}</QueryState>
  </Card>;
}

function MappingGroup({ id, group, disabled, onSave }) {
  const [choice, setChoice] = useState(undefined);
  const [choiceName, setChoiceName] = useState("");
  const [related, setRelated] = useState(null);
  const [error, setError] = useState("");
  const value = choice ?? group.target_id ?? group.suggested_id ?? "";
  async function showExample() {
    setError("");
    try {
      const batch = await readImport(id);
      setRelated(await findPreviewRow(id, group.excel_row, batch.statistics.total_rows));
    } catch (failure) {
      setError(importError(failure));
    }
  }
  return <div className="space-y-3 rounded-xl border border-outline p-3">
    <h4 className="break-words font-semibold">{group.source_value}</h4>
    <p className="text-sm">{[group.source_client, `Пов’язаних записів: ${group.row_count}`].filter(Boolean).join(" · ")}</p>
    <Field label={workLinks[group.field]}>
      <Select value={value} disabled={disabled} onChange={(event) => setChoice(event.target.value)}>
        <option value="">Скинути ручне зіставлення</option>
        {value && !group.candidates.some((candidate) => candidate.id === value) && <option value={value}>{choiceName || value}</option>}
        {group.candidates.map((candidate) => <option key={candidate.id} value={candidate.id} disabled={!candidate.available}>
          {[candidate.name, candidate.code, candidate.is_active === false && "Неактивний", !candidate.available && "Недоступний"].filter(Boolean).join(" · ")}
        </option>)}
      </Select>
    </Field>
    {!disabled && <DirectoryPicker field={group.field} label={workLinks[group.field]} historical onPick={(id, name) => { setChoice(id); setChoiceName(name); }} />}
    <div className="flex flex-wrap gap-2">
      <Button disabled={disabled || choice === undefined} onClick={async () => {
        if (await onSave("mappings", { changes: [{ group_id: group.group_id, target_id: choice || null }] })) setChoice(undefined);
      }}>Зберегти для групи</Button>
      {group.excel_row != null && <Button variant="outline" onClick={showExample}>Переглянути вихідний рядок</Button>}
    </div>
    {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    {related && <Modal open title={`Рядок Excel ${related.excel_row}`} onClose={() => setRelated(null)}><WorkRowEditor row={related} /></Modal>}
  </div>;
}
