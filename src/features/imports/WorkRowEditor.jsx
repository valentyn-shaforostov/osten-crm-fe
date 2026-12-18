import { useTask } from "@/features/tasks/hooks/useTasks";
import { useEvent } from "@/features/events/hooks/useEvents";
import { useClient } from "@/features/clients/hooks/useClients";
import { useProject } from "@/features/projects/hooks/useProjects";
import { plannedLabel } from "@/features/work/fields";
import { QueryState } from "./shared";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Field, Notice, Select } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { TASK_PRIORITIES } from "@/features/tasks/utils/taskLabels";
import { durationInput, durationSchema, parseDuration, parseTags } from "@/features/work/fields";
import { DirectoryPicker } from "./DirectoryPicker";
import { Issues } from "./shared";
import { workDate, workEntityPath, workLinks, workStatuses, workTypes } from "./workModel";

const labels = {
  title: "Назва", status: "Статус", priority: "Пріоритет", start_date: "Дата початку", end_date: "Дата завершення планового періоду",
  starts_at: "Початок події", ends_at: "Завершення події", description: "Опис", location: "Локація",
  legacy_correspondence: "Кореспонденція", tags: "Теги", planned_minutes: "Розрахунковий час",
  client_id: "Клієнт", project_id: "Проєкт", employee_id: "Виконавець",
};
const dateFields = { task: ["start_date", "end_date"], event: ["starts_at", "ends_at"] };
const noValue = "Не зазначено";
const values = (value) => Array.isArray(value) ? value.join(", ") : value == null || value === "" ? noValue : String(value);

export function WorkRowEditor({ row, editable, onSave }) {
  const { hasPermission } = useAuth();
  const draft = row.draft || {};
  const [decision, setDecision] = useState(() => row.override || {});
  const [error, setError] = useState("");
  const [comparison, setComparison] = useState(null);
  const client = useClient(draft.client_id);
  const project = useProject(draft.project_id);
  const type = decision.entity_type ?? draft.entity_type ?? "";
  function update(field, value) {
    setDecision((previous) => ({ ...previous, [field]: value }));
  }
  function inherit(field) {
    setDecision((previous) => {
      const next = { ...previous };
      delete next[field];
      return next;
    });
  }
  function changeType(entityType) {
    setDecision((previous) => {
      const next = { ...previous, entity_type: entityType };
      for (const field of [...dateFields.task, ...dateFields.event]) delete next[field];
      for (const field of dateFields[entityType] || []) next[field] = null;
      if (next.status && !workStatuses(entityType)[next.status]) delete next.status;
      return next;
    });
  }
  async function submit(event) {
    event.preventDefault();
    setError("");
    if (["starts_at", "ends_at"].some((key) => decision[key] && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/.test(decision[key]))) {
      setError("Вкажіть дату й час події з явним зміщенням, наприклад 2026-10-25T03:15:00+03:00.");
      return;
    }
    if (typeof decision.planned_minutes === "string" && !durationSchema.safeParse(decision.planned_minutes).success) {
      setError("Вкажіть розрахунковий час у форматі ГГ:ХХ.");
      return;
    }
    const saved = await onSave({
      ...decision,
      ...(typeof decision.planned_minutes === "string" ? { planned_minutes: parseDuration(decision.planned_minutes) } : {}),
      ...(typeof decision.tags === "string" ? { tags: parseTags(decision.tags) } : {}),
    });
    if (!saved) setError("Рішення збережено у формі. Перевірте актуальний стан партії та повторіть дію.");
  }

  function edit(field) {
    const override = Object.hasOwn(decision, field);
    const value = override ? decision[field] : draft[field];
    const display = field === "planned_minutes" && typeof value !== "string" ? durationInput(value)
      : Array.isArray(value) ? value.join("\n") : value ?? "";
    const options = field === "status" ? workStatuses(type) : field === "priority" ? TASK_PRIORITIES : null;
    const relation = field.split("_id")[0];
    return <div key={field} className="min-w-0 space-y-1">
      <Field label={labels[field]}>
        {options ? <Select value={display} onChange={(e) => update(field, e.target.value || null)}>
          <option value="">Не зазначено</option>{Object.entries(options).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </Select> : ["description", "legacy_correspondence", "tags"].includes(field)
          ? <textarea className="min-h-20 w-full rounded-xl border border-outline p-2" value={display} onChange={(e) => update(field, e.target.value || (field === "tags" ? [] : null))} />
          : <Input value={display} readOnly={Boolean(workLinks[relation])} type={["start_date", "end_date"].includes(field) ? "date" : "text"} onChange={(e) => update(field, e.target.value || null)} />}
      </Field>
      <div className="flex flex-wrap items-start gap-2">
        {workLinks[relation] && <DirectoryPicker field={relation} label={labels[field]} historical onPick={(id) => update(field, id)} />}
        {field !== "title" && <Button variant="ghost" onClick={() => update(field, null)}>Очистити</Button>}
        {override && <Button variant="ghost" onClick={() => inherit(field)}>Успадкувати</Button>}
      </div>
    </div>;
  }

  return <div className="min-w-0 space-y-4">
    <section className="text-sm">
      {(["blocking_issues", "errors", "warnings"]).map((field) => Boolean(row[field]?.length) && <div key={field} className="mb-2">
        <h4 className="font-semibold">{{ blocking_issues: "Блокувальні помилки", errors: "Помилки", warnings: "Попередження" }[field]}</h4>
        <Issues items={row[field]} />
      </div>)}
      <p>Історичний автор · {noValue}</p>
      {client.data && <p>Зіставлений клієнт · {client.data.name}</p>}
      {project.data && <p>Зіставлений проєкт · {project.data.name}{project.data.client?.name && ` · Клієнт проєкту: ${project.data.client.name}`}</p>}
    </section>
    <details className="rounded-xl border border-outline p-3">
      <summary className="cursor-pointer font-semibold">Вихідні дані Excel</summary>
      <dl className="mt-3 space-y-2 whitespace-pre-wrap wrap-anywhere text-sm">{Object.entries(row.source_values || {}).map(([key, value]) => <div key={key}><dt className="font-semibold">{key}</dt><dd>{values(value)}</dd></div>)}</dl>
    </details>
    <details open={!editable} className="rounded-xl border border-outline p-3">
      <summary className="cursor-pointer font-semibold">Підготовлені значення</summary>
      <dl className="mt-3 space-y-2 whitespace-pre-wrap wrap-anywhere text-sm">{Object.entries(labels).map(([key, label]) => <div key={key}><dt className="font-semibold">{label}</dt><dd>{key === "status" ? workStatuses(draft.entity_type)[draft.status] || noValue : key === "priority" ? TASK_PRIORITIES[draft.priority] || noValue : values(draft[key])}</dd></div>)}</dl>
    </details>
    {Boolean(draft.possible_duplicates?.length) && <section className="space-y-2 rounded-xl border border-outline p-3">
      <h4 className="font-semibold">Потенційні дублікати</h4>
      {draft.possible_duplicates.map((id) => {
        const url = workEntityPath(draft.entity_type, id);
        return <div key={id} className="wrap-anywhere text-sm">{url && [".view", ".view_all"].some((permission) => hasPermission(`${draft.entity_type}s${permission}`))
          ? <Button variant="outline" onClick={() => setComparison(id)}>Порівняти з записом {id.slice(0, 8)}</Button> : id}</div>;
      })}
    </section>}
    {comparison && <DuplicateComparison id={comparison} draft={draft} />}
    {editable && <form className="space-y-4" onSubmit={submit}>
      <Field label="Тип запису"><Select value={type} onChange={(event) => changeType(event.target.value)}>
        <option value="" disabled>Оберіть тип</option>{Object.entries(workTypes).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </Select></Field>
      <div className="grid gap-3 sm:grid-cols-2">
        {["title", "status", "priority", ...(dateFields[type] || []), "client_id", "project_id", "employee_id", "description", "location", "planned_minutes", "legacy_correspondence", "tags"].map(edit)}
      </div>
      <Field label="Рішення"><Select value={decision.action ?? "auto"} onChange={(event) => update("action", event.target.value)}>
        <option value="auto">Автоматичне рішення</option><option value="create">Підтвердити окремий запис</option><option value="skip">Виключити рядок</option>
      </Select></Field>
      <Notice kind="error">{error}</Notice>
      <Button type="submit">Зберегти виправлення</Button>
    </form>}
  </div>;
}


function DuplicateComparison({ id, draft }) {
  const type = draft.entity_type;
  const task = useTask(type === "task" ? id : undefined);
  const event = useEvent(type === "event" ? id : undefined);
  return <QueryState query={type === "task" ? task : event}>{(current) => {
    const entries = [
      ["Назва", draft.title, current.title],
      ["Статус", workStatuses(type)[draft.status], workStatuses(type)[current.status]],
      ["Пріоритет", TASK_PRIORITIES[draft.priority], TASK_PRIORITIES[current.priority]],
      ["Клієнт", draft.client_id, current.client?.id ?? current.client_id],
      ["Проєкт", draft.project_id, current.project_id],
      ["Дата", workDate(draft), workDate({ ...current, entity_type: type })],
      ["Опис", draft.description, current.description],
      ["Розрахунковий час", plannedLabel(draft.planned_minutes), plannedLabel(current.planned_minutes)],
    ];
    return <div className="space-y-2 rounded-xl border border-outline p-3 text-sm">
      <Link className="underline" to={workEntityPath(type, id)} target="_blank" rel="noopener">Відкрити наявний запис</Link>
      <div className="grid grid-cols-2 gap-2 font-bold"><span>Підготовлений рядок</span><span>Наявний запис</span></div>
      {entries.map(([label, left, right]) => <dl key={label} className="grid grid-cols-2 gap-x-2 border-t border-outline pt-1 whitespace-pre-wrap wrap-anywhere">
        <dt className="col-span-2 font-semibold">{label}</dt><dd>{values(left)}</dd><dd>{values(right)}</dd>
      </dl>)}
    </div>;
  }}</QueryState>;
}
