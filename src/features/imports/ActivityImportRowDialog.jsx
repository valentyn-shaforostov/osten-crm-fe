import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { TablePagination } from "@/components/ui/table-pagination";
import { expenseCategoriesApi } from "@/features/finances/api/finances.api";
import { getActivity, getActivityTypes } from "@/features/activities/api/activities.api";
import { activityDuration } from "@/features/activities/utils/activity";
import { DirectoryPicker } from "./DirectoryPicker";
import { activityMappingFields, isHistoricalExpense, needsDuplicateDecision } from "./activityModel";
import { pageSize, rowStates, uuidPattern } from "./model";
import { useImportRead } from "./queries";
import { Issues, QueryState } from "./shared";

const rowFields = [
  ["activity_date", "Дата", "date"], ["description", "Опис", "text"],
  ["employee_id", "Співробітник", "uuid"], ["project_id", "Проєкт", "uuid"],
  ["client_id", "Клієнт", "uuid"], ["task_id", "Завдання", "uuid"], ["event_id", "Подія", "uuid"],
  ["activity_type_id", "Вид діяльності", "uuid"], ["expense_category_id", "Категорія витрат", "uuid"],
  ["duration_seconds", "Фактична тривалість у секундах", "seconds"], ["rounded_seconds", "Округлена тривалість у секундах", "seconds"],
  ["fixed_fee", "Фіксована плата", "boolean"], ["currency", "Валюта", "currency"],
  ["billable_amount", "Оплачувана сума", "amount"], ["non_billable_amount", "Неоплачувана сума", "amount"],
  ["expense_status", "Статус витрати", "text"], ["invoice", "Історичний інвойс", "text"],
];

function Values({ entries }) {
  return <dl className="grid gap-2 text-sm sm:grid-cols-2">
    {entries.map(([label, value]) => <div key={label} className="min-w-0">
      <dt className="text-copy-muted">{label}</dt><dd className="whitespace-pre-wrap [overflow-wrap:anywhere]">
        {typeof value === "boolean" ? value ? "Так" : "Ні" : value ?? "Не зазначено"}
      </dd>
    </div>)}
  </dl>;
}

export function ActivityImportRowDialog({ id, row, report, editable, busy, onClose, onSave }) {
  const draft = (report ? row.work : row.draft) || {};
  const [override, setOverride] = useState(() => row.override || {});
  const expense = isHistoricalExpense(row);
  const [edit, setEdit] = useState(expense && editable);
  const [field, setField] = useState(expense ? "expense_category_id" : "description");
  const duplicate = !report && needsDuplicateDecision(row);
  const saveAction = (action, match_id = null) => onSave({ ...override, action, match_id });

  function setValue(key, value) {
    setOverride((previous) => ({ ...previous, [key]: value }));
  }

  return <Modal open title={`Рядок Excel № ${row.excel_row}`} dismissible={!busy} onClose={onClose}>
    <div className="space-y-4">
      <p className="text-sm font-semibold">{rowStates[row.status]} · {expense ? "Історична витрата" : "Історична активність"}</p>
      <details>
        <summary className="cursor-pointer font-semibold">Вихідні дані Excel</summary>
        <Values entries={Object.entries(row.source_values || {})} />
      </details>
      <details open>
        <summary className="cursor-pointer font-semibold">Підготовлені дані CRM</summary>
        <Values entries={[
          ...rowFields.map(([key, label, type]) => [label, type === "seconds" ? activityDuration(draft[key]) : draft[key]]),
          ["Вид діяльності у файлі", draft.activity_type_name], ["Вихідний статус інвойсу", draft.historical_invoice],
          ["Історична оплачуваність проєкту", draft.historical_project_billable], ["Номер однакового екземпляра", draft.occurrence],
          ["Співробітник активний", draft.employee_active],
        ]} />
      </details>
      <details>
        <summary className="cursor-pointer font-semibold">Ручні перевизначення</summary>
        <Values entries={rowFields.filter(([key]) => Object.hasOwn(row.override || {}, key)).map(([key, label]) => [label, row.override[key]])} />
      </details>
      <div><h4 className="font-semibold">Помилки</h4><Issues items={row.errors || [...(row.issues || []), ...(row.error_code ? [{ code: row.error_code }] : [])]} /></div>
      <div><h4 className="font-semibold">Блокування</h4><Issues items={row.blocking_issues || []} /></div>
      {row.expense_id && <Values entries={[["ID витрати", row.expense_id]]} />}
      <div><h4 className="font-semibold">Попередження</h4><Issues items={row.warnings || []} /></div>
      {!!row.transformations?.length && <details><summary className="cursor-pointer font-semibold">Автоматична підготовка</summary>
        <Issues items={row.transformations.map((code) => ({ code }))} />
      </details>}
      {duplicate && <div className="space-y-2 rounded-xl border border-outline p-3">
        <h4 className="font-semibold">Потенційний дублікат</h4>
        {draft.occurrence > 1 && <p>Однаковий екземпляр № {draft.occurrence} у цьому файлі.</p>}
        {draft.possible_duplicates?.map((candidate) => <DuplicateCandidate key={candidate} id={candidate}
          disabled={busy || !editable} onMatch={() => saveAction("auto", candidate)} />)}
        {editable && <Button disabled={busy} onClick={() => saveAction("create")}>Зберегти окрему активність</Button>}
      </div>}
      {editable && <div className="flex flex-wrap gap-2">
        <Button variant="outline" disabled={busy} onClick={() => setEdit(!edit)}>{edit ? "Закрити редактор" : "Редагувати рядок"}</Button>
        <Button variant="outline" disabled={busy} onClick={() => saveAction(row.status === "skipped" ? "auto" : "skip")}>
          {row.status === "skipped" ? "Повернути в імпорт" : "Виключити з імпорту"}
        </Button>
      </div>}
      {editable && edit && <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); onSave(override); }}>
        {expense && <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={override.approve_expense === true} disabled={busy}
            onChange={(event) => setValue("approve_expense", event.target.checked)} />
          Погодити імпорт цієї витрати
        </label>}
        <Field label="Поле для коригування">
          <Select value={field} onChange={(event) => setField(event.target.value)}>
            {rowFields.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </Select>
        </Field>
        <OverrideField key={field} id={id} row={row} definition={rowFields.find(([key]) => key === field)}
          value={Object.hasOwn(override, field) ? override[field] : draft[field]} onChange={(value) => setValue(field, value)} />
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled={busy} onClick={() => setOverride(({ [field]: removed, ...rest }) => {
            void removed;
            return rest;
          })}>Успадкувати підготовлене значення</Button>
          <Button variant="outline" disabled={busy} onClick={() => setValue(field, null)}>Очистити поле</Button>
          <Button type="submit" disabled={busy || (override[field] != null && field.endsWith("_id") && !uuidPattern.test(override[field]))}>Зберегти коригування</Button>
        </div>
      </form>}
    </div>
  </Modal>;
}

function OverrideField({ definition: [field, label, type], value, onChange, id, row }) {
  const relation = field.replace(/_id$/, "");
  return <>
    <Field label={label}>
      {type === "boolean" || type === "currency"
        ? <Select value={value ?? ""} onChange={(event) => onChange(event.target.value === "" ? null : type === "boolean" ? event.target.value === "true" : event.target.value)}>
          <option value="">Не зазначено</option>
          {(type === "boolean" ? [["true", "Так"], ["false", "Ні"]] : ["UAH", "USD", "EUR"].map((currency) => [currency, currency]))
            .map(([key, text]) => <option key={key} value={key}>{text}</option>)}
        </Select>
        : <Input type={type === "seconds" || type === "amount" ? "number" : type === "date" ? "date" : "text"} value={value ?? ""}
          min={type === "seconds" ? 0 : undefined} max={type === "seconds" ? 2147483647 : undefined}
          step={type === "amount" ? "any" : undefined}
          onChange={(event) => onChange(event.target.value === "" ? null : type === "seconds" ? Number(event.target.value) : event.target.value)} />}
    </Field>
    {type === "uuid" && ["client", "project", "employee"].includes(relation) &&
      <DirectoryPicker field={relation} label={activityMappingFields[relation]} historical onPick={onChange} />}
    {["activity_type", "expense_category"].includes(relation) && <MetadataPicker field={relation} label={label} onPick={onChange} />}
    {type === "uuid" && ["task", "event"].includes(relation) && <WorkPicker id={id} excelRow={row.excel_row} field={relation} label={label} onPick={onChange} />}
  </>;
}

function WorkPicker({ id, excelRow, field, label, onPick }) {
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const query = useImportRead(id, "candidates", { field, excel_row: excelRow, page, page_size: pageSize }, open);
  return <div className="space-y-2">
    <Button variant="outline" onClick={() => setOpen(!open)}>Вибрати зі списку проєкту</Button>
    {open && <QueryState query={query}>{(data) => <>
      <Select aria-label={label} value="" onChange={(event) => { if (event.target.value) onPick(event.target.value); }}>
        <option value="">{data.total ? "Виберіть запис" : "Немає доступних записів проєкту"}</option>
        {data.items.flatMap((group) => group.candidates).map((item) => <option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}
      </Select>
      <TablePagination page={page} pageSize={pageSize} total={data.total} onPage={setPage} />
    </>}</QueryState>}
  </div>;
}

function DuplicateCandidate({ id, onMatch, disabled }) {
  const [open, setOpen] = useState(false);
  const query = useQuery({ queryKey: ["activities", "detail", id], queryFn: ({ signal }) => getActivity(id, signal), enabled: open, retry: false });
  return <div className="space-y-2">
    <Button variant="outline" onClick={() => setOpen(!open)}>{open ? "Приховати порівняння" : "Порівняти з активністю CRM"}</Button>
    {open && <QueryState query={query}>{(item) => <>
      <Values entries={[
        ["Співробітник", [item.user?.last_name, item.user?.first_name].filter(Boolean).join(" ")], ["Дата", item.activity_date],
        ["Проєкт", item.project?.name || item.project_id], ["Клієнт", item.client_id], ["Опис", item.description],
        ["Фактичний час", activityDuration(item.duration_seconds)], ["Округлений час", activityDuration(item.rounded_seconds)],
        ["Історичний інвойс", item.historical_invoice], ["Історична оплачуваність проєкту", item.historical_project_billable],
        ["Фіксована плата", item.fixed_fee], ["Оплачувана сума", item.billable_amount], ["Неоплачувана сума", item.non_billable_amount], ["Валюта", item.currency],
      ]} />
      <Button disabled={disabled} onClick={onMatch}>Позначити як уже імпортовану</Button>
    </>}</QueryState>}
  </div>;
}

function MetadataPicker({ field, label, onPick }) {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const type = field === "activity_type";
  const query = useQuery({
    queryKey: type ? ["activity-types"] : ["imports", "expense-category-directory", page],
    queryFn: ({ signal }) => type ? getActivityTypes(signal) : expenseCategoriesApi.list({ page, page_size: pageSize }, signal),
    enabled: open,
    retry: false,
  });
  return <div className="space-y-2">
    <Button variant="outline" aria-expanded={open} onClick={() => setOpen(!open)}>Вибрати з довідника</Button>
    {open && <QueryState query={query}>{(data) => <>
      <Select aria-label={`Запис довідника · ${label}`} value="" onChange={(event) => { if (event.target.value) onPick(event.target.value); }}>
        <option value="">Виберіть значення</option>
        {(type ? data : data.items).map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </Select>
      {!type && <TablePagination page={page} pageSize={pageSize} total={data.total} onPage={setPage} />}
    </>}</QueryState>}
  </div>;
}
