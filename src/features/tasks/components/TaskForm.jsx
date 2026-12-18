import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { toLocalDateTime } from "@/features/events/utils/eventLabels";
import { WorkAssignment, WorkFields, WorkPriority, WorkRelations } from "@/features/work/WorkFields";
import { commonValues } from "@/features/work/fields";
import { taskPayload, taskSchema } from "@/features/tasks/utils/taskValidation";

export function TaskForm({ task, initialProject, initialDueAt, onSubmit, onCancel, isPending }) {
  const { hasPermission } = useAuth();
  const canAssign = hasPermission("tasks.assign");
  const defaults = {
    ...commonValues(task, initialProject),
    assignee_id: task?.assignee_id ?? task?.assignee?.id ?? "",
    start_date: task?.start_date ?? "",
    end_date: task?.end_date ?? "",
    due_at: task ? toLocalDateTime(task.due_at) : initialDueAt || "",
    priority: task?.priority ?? "medium",
  };
  const { register, handleSubmit, setError, control, setValue, formState: { errors, dirtyFields } } = useForm({
    resolver: zodResolver(taskSchema), defaultValues: defaults,
  });
  const [items, setItems] = useState([]); const [itemTitle, setItemTitle] = useState("");
  const addItem = () => { const title = itemTitle.trim(); if (!title) return; setItems((current) => [...current, { id: crypto.randomUUID(), title }]); setItemTitle(""); };
  const move = (index, direction) => setItems((current) => { const next = [...current]; const target = index + direction; if (target < 0 || target >= next.length) return current; [next[index], next[target]] = [next[target], next[index]]; return next; });
  async function submit(values) {
    try {
      const payload = taskPayload(values, task ? [] : items, task ? dirtyFields : undefined);
      if (!canAssign) delete payload.assignee_id;
      await onSubmit(payload);
    } catch (error) {
      Object.entries(error.fieldErrors || {}).forEach(([field, message]) => setError(field, { message }));
    }
  }

  return <form className="space-y-4" onSubmit={handleSubmit(submit)}>
    <Field label="Назва" error={errors.title?.message}><Input autoFocus maxLength={255} {...register("title")} /></Field>
    <WorkRelations control={control} setValue={setValue} errors={errors} initialProject={initialProject} entity={task} />
    <div className="grid gap-4 sm:grid-cols-2">
      <WorkAssignment id={defaults.assignee_id} person={task?.assignee} name="assignee_id" label="Виконавець" allowed={canAssign} register={register} errors={errors} />
      <WorkPriority register={register} />
      <Field label="Дата початку"><Input type="date" {...register("start_date")} /></Field>
      <Field label="Дата завершення планового періоду" error={errors.end_date?.message}><Input type="date" {...register("end_date")} /></Field>
      <Field label="Точний кінцевий строк · Europe/Kyiv" error={errors.due_at?.message}><Input type="datetime-local" step="1" {...register("due_at")} /></Field>
    </div>
    <WorkFields register={register} errors={errors} descriptionLimit={20000} />
    {!task && <fieldset className="space-y-2"><legend className="text-sm font-semibold">Чек-лист</legend><div className="flex gap-2"><Input value={itemTitle} onChange={(event) => setItemTitle(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addItem(); } }} placeholder="Додати пункт" /><Button type="button" variant="outline" onClick={addItem}><Plus className="size-4" /></Button></div>{items.map((item, index) => <div key={item.id} className="flex items-center gap-2 rounded-xl bg-canvas-soft p-2"><Input value={item.title} onChange={(event) => setItems((current) => current.map((entry) => entry.id === item.id ? { ...entry, title: event.target.value } : entry))} /><button type="button" aria-label="Вгору" onClick={() => move(index, -1)}><ArrowUp className="size-4" /></button><button type="button" aria-label="Вниз" onClick={() => move(index, 1)}><ArrowDown className="size-4" /></button><button type="button" aria-label="Видалити" onClick={() => setItems((current) => current.filter((entry) => entry.id !== item.id))}><Trash2 className="size-4 text-danger" /></button></div>)}</fieldset>}
    <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onCancel}>Скасувати</Button><Button type="submit" disabled={isPending}>{isPending ? "Зберігаємо…" : task ? "Зберегти" : "Створити завдання"}</Button></div></form>;
}
