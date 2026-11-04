import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { useCreateActivity } from "@/features/activities/hooks/useActivities";
import { localDateValue } from "@/features/activities/utils/activity";
import { useProjects } from "@/features/projects/hooks/useProjects";
import { errorMessage } from "@/lib/api-data";

const schema = z.object({ project_id: z.string().min(1, "Оберіть проєкт"), date: z.string().min(1, "Оберіть дату"), hours: z.coerce.number().int("Вкажіть ціле число").min(0, "Години не можуть бути від’ємними"), minutes: z.coerce.number().int("Вкажіть ціле число").min(0, "Хвилини не можуть бути від’ємними").max(59, "Вкажіть від 0 до 59 хвилин"), description: z.string().max(20000, "Опис занадто довгий"), is_billable: z.boolean() }).refine((data) => data.hours * 60 + data.minutes > 0, { path: ["minutes"], message: "Тривалість має бути більшою за нуль" });

export function ActivityCreateDialog({ open, onClose, onCreated }) {
  const mutation = useCreateActivity(); const [search, setSearch] = useState(""); const [debounced, setDebounced] = useState(""); const [submitError, setSubmitError] = useState("");
  const projects = useProjects({ page: 1, page_size: 50, search: debounced || undefined, is_archived: false, sort: "name", order: "asc" });
  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: { project_id: "", date: localDateValue(), hours: 0, minutes: 0, description: "", is_billable: false } });
  useEffect(() => { const timer = window.setTimeout(() => setDebounced(search.trim()), 300); return () => window.clearTimeout(timer); }, [search]);
  const close = () => { if (!mutation.isPending) { reset(); setSearch(""); setSubmitError(""); onClose(); } };
  const projectField = register("project_id");
  const submit = async (values) => { setSubmitError(""); try { await mutation.mutateAsync({ project_id: values.project_id, started_at: new Date(`${values.date}T12:00:00`).toISOString(), duration_seconds: (values.hours * 60 + values.minutes) * 60, description: values.description.trim() || null, is_billable: values.is_billable }); reset(); setSearch(""); onClose(); onCreated?.(); } catch (error) { setSubmitError(errorMessage(error, "Не вдалося додати активність")); } };
  return <Modal open={open} title="Додати активність" onClose={close}><form className="space-y-4" onSubmit={handleSubmit(submit)}><p className="text-sm text-copy-muted">Вкажіть виконану роботу та проєкт, до якого вона належить</p><Field label="Проєкт" error={errors.project_id?.message}><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Пошук проєкту" aria-label="Пошук проєкту" /><select className="mt-2 h-11 w-full rounded-xl border border-outline bg-surface px-3 text-sm" {...projectField} onChange={(event) => { projectField.onChange(event); const project = (projects.data?.items || []).find((item) => String(item.id) === event.target.value); setValue("is_billable", Boolean(project?.is_billable)); }}><option value="">Оберіть проєкт</option>{(projects.data?.items || []).map((project) => <option key={project.id} value={project.id}>{[project.project_number, project.name].filter(Boolean).join(" · ")}</option>)}</select></Field><Field label="Дата" error={errors.date?.message}><Input type="date" {...register("date")} /></Field><div className="grid grid-cols-2 gap-3"><Field label="Години" error={errors.hours?.message}><Input type="number" min="0" step="1" {...register("hours")} /></Field><Field label="Хвилини" error={errors.minutes?.message}><Input type="number" min="0" max="59" step="1" {...register("minutes")} /></Field></div><Field label="Опис виконаної роботи" error={errors.description?.message}><textarea className="min-h-28 w-full rounded-xl border border-outline bg-surface px-4 py-3 text-sm" placeholder="Опишіть виконану роботу" {...register("description")} /></Field><label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" className="size-4 accent-ink" {...register("is_billable")} />Оплачуваний час</label>{submitError && <p role="alert" className="text-sm text-danger">{submitError}</p>}<div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={close} disabled={mutation.isPending}>Скасувати</Button><Button type="submit" disabled={mutation.isPending}>{mutation.isPending ? "Додаємо…" : "Додати активність"}</Button></div></form></Modal>;
}
