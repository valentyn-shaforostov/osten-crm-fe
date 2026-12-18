import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Field, Notice, Select } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { todayKey, zonedDateKey } from "@/features/calendar/utils/calendarDates";
import { useEvents } from "@/features/events/hooks/useEvents";
import { expenseCategoriesApi } from "@/features/finances/api/finances.api";
import { DirectoryPicker } from "@/features/imports/DirectoryPicker";
import { useTasks } from "@/features/tasks/hooks/useTasks";
import { getActivityTypes } from "../api/activities.api";
import { durationInput, durationPayload } from "../utils/activity";

export function ActivityForm({ activity, pending, error, onClose, onSubmit }) {
  const { hasPermission } = useAuth();
  const [advanced, setAdvanced] = useState(false);
  const [validation, setValidation] = useState("");
  const [changes, setChanges] = useState({});
  const [names, setNames] = useState({});
  const date = activity?.activity_date || zonedDateKey(activity?.started_at) || (activity ? "" : todayKey());
  const value = (field, fallback = "") => Object.hasOwn(changes, field) ? changes[field] : activity?.[field] ?? fallback;
  const change = (field, next) => setChanges((previous) => ({ ...previous, [field]: next }));
  const project = value("project_id");
  const types = useQuery({ queryKey: ["activity-types"], queryFn: ({ signal }) => getActivityTypes(signal), retry: false });
  const expensesAllowed = hasPermission("expense_categories.view");
  const categories = useQuery({ queryKey: ["finances", "expense-categories", "activity-form"], enabled: advanced && expensesAllowed,
    queryFn: ({ signal }) => expenseCategoriesApi.list({ is_active: true, page: 1, page_size: 100 }, signal), retry: false });

  function submit(event) {
    event.preventDefault();
    const payload = activity ? { ...changes } : { activity_date: date, is_billable: false, ...changes };
    for (const key of ["duration_seconds", "rounded_seconds"]) {
      if (!Object.hasOwn(payload, key)) continue;
      payload[key] = durationPayload(payload[key]);
      if (Number.isNaN(payload[key]) || (key === "duration_seconds" && activity?.started_at && !payload[key])) {
        setValidation(activity?.started_at && key === "duration_seconds"
          ? "Для запису з початком вкажіть додатну тривалість у форматі ГГ:ХХ."
          : "Вкажіть тривалість у форматі ГГ:ХХ або ГГ:ХХ:СС.");
        return;
      }
    }
    for (const [key, data] of Object.entries(payload)) if (data === "") payload[key] = null;
    setValidation("");
    onSubmit(payload);
  }

  function chooseRelation(field, next, label) {
    setNames((previous) => ({ ...previous, [field]: label }));
    setChanges((previous) => ({
      ...previous, [field]: next,
      ...(field === "project_id" ? { task_id: null, event_id: null, client_id: null } : {}),
      ...(field === "task_id" && next ? { event_id: null } : {}),
      ...(field === "event_id" && next ? { task_id: null } : {}),
    }));
  }

  return <form className="space-y-4" onSubmit={submit}>
    {activity?.historical && <p className="font-semibold">Історична активність</p>}
    <Field label="Дата виконання">
      <Input type="date" required value={value("activity_date", date)} onChange={(event) => change("activity_date", event.target.value)} />
    </Field>
    <Field label="Фактичний час (ГГ:ХХ)">
      <Input value={changes.duration_seconds ?? durationInput(activity?.duration_seconds)} inputMode="text" placeholder="00:30"
        onChange={(event) => change("duration_seconds", event.target.value)} />
    </Field>
    <RelationField field="project" name={names.project_id ?? activity?.project?.name} selected={project} allowed={hasPermission("projects.view")}
      onPick={(next, name) => chooseRelation("project_id", next, name)} />
    <Field label="Опис">
      <textarea className="min-h-24 w-full rounded-xl border border-outline bg-surface p-3 text-sm"
        maxLength={20000} value={value("description")} onChange={(event) => change("description", event.target.value)} />
    </Field>
    <CatalogField label="Вид діяльності" value={value("activity_type_id")} options={types.data} failed={types.isError}
      onChange={(next) => change("activity_type_id", next)} />
    {!activity?.historical && <CatalogField label="Оплачуваний час" value={String(value("is_billable", activity ? "" : false))}
      options={[{ id: "true", name: "Так" }, { id: "false", name: "Ні" }]}
      onChange={(next) => change("is_billable", next === "" ? null : next === "true")} />}
    <Button variant="outline" aria-expanded={advanced} onClick={() => setAdvanced(!advanced)}>Додаткові поля</Button>
    {advanced && <div className="space-y-3">
      <Field label="Округлений час (ГГ:ХХ)">
        <Input value={changes.rounded_seconds ?? durationInput(activity?.rounded_seconds)} placeholder="00:30"
          onChange={(event) => change("rounded_seconds", event.target.value)} />
      </Field>
      <RelationField field="client" name={names.client_id} selected={value("client_id")} allowed={hasPermission("clients.view")}
        onPick={(next, name) => chooseRelation("client_id", next, name)} />
      <RelatedWorkFields project={project} task={value("task_id")} event={value("event_id")}
        onChange={chooseRelation} hasPermission={hasPermission} />
      <CatalogField label="Фіксована плата" value={String(value("fixed_fee"))}
        options={[{ id: "true", name: "Так" }, { id: "false", name: "Ні" }]}
        onChange={(next) => change("fixed_fee", next === "" ? null : next === "true")} />
      <CatalogField label="Валюта" value={value("currency")} options={["UAH", "EUR", "USD"].map((code) => ({ id: code, name: code }))}
        onChange={(next) => change("currency", next)} />
      {expensesAllowed && <CatalogField label="Категорія витрат" value={value("expense_category_id")} options={categories.data?.items}
        failed={categories.isError} onChange={(next) => change("expense_category_id", next)} />}
      <Field label="Статус витрати"><Input value={value("expense_status")} onChange={(event) => change("expense_status", event.target.value)} /></Field>
      {hasPermission("finances.company.view") && [["billable_amount", "Оплачувана сума"], ["non_billable_amount", "Неоплачувана сума"]]
        .map(([field, label]) => <Field key={field} label={label}><Input type="number" step="any" value={value(field)}
          onChange={(event) => change(field, event.target.value)} /></Field>)}
    </div>}
    <Notice kind="error">{validation || error}</Notice>
    <div className="flex flex-wrap justify-end gap-2">
      <Button variant="outline" disabled={pending} onClick={onClose}>Скасувати</Button>
      <Button type="submit" disabled={pending || (activity && !Object.keys(changes).length)}>{pending ? "Зберігаємо…" : activity ? "Зберегти" : "Додати активність"}</Button>
    </div>
  </form>;
}

function RelationField({ field, name, selected, allowed, onPick }) {
  const label = field === "project" ? "Проєкт" : "Клієнт";
  return <div className="space-y-1">
    <p className="text-sm font-semibold">{label} · {selected ? name || selected : "Не зазначено"}</p>
    {allowed && <div className="space-y-2">
      <DirectoryPicker field={field} label={label} onPick={onPick} />
      {selected && <Button variant="outline" onClick={() => onPick(null)}>Очистити</Button>}
    </div>}
  </div>;
}

function CatalogField({ label, value, options = [], failed, onChange }) {
  return <Field label={label} error={failed ? "Не вдалося завантажити довідник." : undefined}>
    <Select value={value ?? ""} onChange={(event) => onChange(event.target.value)}>
      <option value="">Не зазначено</option>
      {value && !options.some(({ id }) => id === value) && <option value={value}>{value}</option>}
      {options.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
    </Select>
  </Field>;
}

function RelatedWorkFields({ project, task, event, onChange, hasPermission }) {
  const taskAccess = ["tasks.view", "tasks.view_all"].some(hasPermission);
  const eventAccess = ["events.view", "events.view_all"].some(hasPermission);
  const params = { project_id: project || undefined, page: 1, page_size: 50 };
  const tasks = useTasks(params, { enabled: !!project && taskAccess });
  const events = useEvents(params, { enabled: !!project && eventAccess });
  return <>
    {taskAccess && <CatalogField label="Завдання" value={task} failed={tasks.isError}
      options={tasks.data?.items.map(({ id, title }) => ({ id, name: title }))} onChange={(next) => onChange("task_id", next)} />}
    {eventAccess && <CatalogField label="Подія" value={event} failed={events.isError}
      options={events.data?.items.map(({ id, title }) => ({ id, name: title }))} onChange={(next) => onChange("event_id", next)} />}
  </>;
}
