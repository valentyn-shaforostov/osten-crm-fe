import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo, useState } from "react";
import { Check, Search, X } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Field, Notice, Select } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useClients } from "@/features/clients/hooks/useClients";
import { PracticeTagsMultiSelect } from "@/features/projects/components/PracticeTagsMultiSelect";
import { usePracticeTags, useProjectCatalog } from "@/features/projects/hooks/useProjectCatalogs";
import { PROJECT_STATUS_OPTIONS, projectEmployeeLabel } from "@/features/projects/utils/projectLabels";
import { projectPayload, projectSchema } from "@/features/projects/utils/projectValidation";
import { errorMessage } from "@/lib/api-data";
import { useUsers } from "@/features/users/hooks/useUsers";

function withCurrent(items, current) { return current?.id && !items.some((item) => item.id === current.id) ? [...items, current] : items; }

export function ProjectForm({ project, onSubmit, onCancel, isPending, submitLabel = "Зберегти" }) {
  const [clientSearch, setClientSearch] = useState("");
  const [debouncedClientSearch, setDebouncedClientSearch] = useState("");
  const [showClientResults, setShowClientResults] = useState(false);
  const [selectedClient, setSelectedClient] = useState(project?.client || null);
  const [pendingPractice, setPendingPractice] = useState(null);
  useEffect(() => { const timer = window.setTimeout(() => setDebouncedClientSearch(clientSearch), 350); return () => window.clearTimeout(timer); }, [clientSearch]);
  const clientsQuery = useClients({ search: debouncedClientSearch, is_archived: false, page: 1, page_size: 50, sort: "name", order: "asc" });
  const usersQuery = useUsers({ is_active: true, page: 1, page_size: 100, sort: "last_name", order: "asc" });
  const practicesQuery = useProjectCatalog("practices", { is_active: true, page_size: 100 }); const stagesQuery = useProjectCatalog("stages", { is_active: true, page_size: 100 });
  const projectTags = project?.tags || project?.practice_tags || [];
  const defaults = useMemo(() => ({ name: project?.name || "", client_id: project?.client_id || project?.client?.id || "", initiator_id: project?.initiator_id || project?.initiator?.id || "", manager_id: project?.manager_id || project?.manager?.id || "", practice_id: project?.practice_id || project?.practice?.id || "", tag_ids: project?.tag_ids || projectTags.map((tag) => tag.id), stage_id: project?.stage_id || project?.stage?.id || "", start_date: project?.start_date?.slice(0, 10) || "", end_date: project?.end_date?.slice(0, 10) || "", description: project?.description || "", is_billable: project?.is_billable ?? true, status: project?.status || "new" }), [project]); // eslint-disable-line react-hooks/exhaustive-deps
  const { register, handleSubmit, reset, setError, setValue, control, formState: { errors, isDirty } } = useForm({ resolver: zodResolver(projectSchema), defaultValues: defaults });
  useEffect(() => reset(defaults), [project]); // eslint-disable-line react-hooks/exhaustive-deps
  const practiceId = useWatch({ control, name: "practice_id" });
  const startDate = useWatch({ control, name: "start_date" });
  const endDate = useWatch({ control, name: "end_date" });
  const clearDate = (field) => setValue(field, "", { shouldDirty: true, shouldValidate: true });
  const tagIds = useWatch({ control, name: "tag_ids" }) || [];
  const tagsQuery = usePracticeTags(practiceId, { page_size: 200, sort: "sort_order", order: "asc" });
  const availableTags = withCurrent(tagsQuery.data?.items || [], null).concat(projectTags.filter((tag) => !(tagsQuery.data?.items || []).some((item) => item.id === tag.id)));
  const submit = async (values) => { const invalidTag = (!project || values.practice_id !== defaults.practice_id || values.tag_ids.some((id) => !defaults.tag_ids.includes(id))) && values.tag_ids.some((id) => { const tag = availableTags.find((item) => item.id === id); const tagPracticeId = tag?.practice_id || tag?.practice?.id; return !tag || (tagPracticeId && String(tagPracticeId) !== String(values.practice_id)); }); if (invalidTag) { setError("tag_ids", { message: "Обраний тег не належить вибраній практиці" }); return; } try { await onSubmit(projectPayload(values, project ? defaults : undefined)); } catch (error) { setError("root", { message: errorMessage(error) }); Object.entries(error.fieldErrors || {}).forEach(([field, message]) => setError(field, { message })); } };
  const clients = withCurrent(clientsQuery.data?.items || [], project?.client); const users = (usersQuery.data?.items || []).filter((user) => user.is_active !== false);
  const selectedClientId = useWatch({ control, name: "client_id" });
  const chooseClient = (client) => { setValue("client_id", client.id, { shouldDirty: true, shouldValidate: true }); setSelectedClient(client); setClientSearch(client.name); setShowClientResults(false); };
  const clearClient = () => { setValue("client_id", "", { shouldDirty: true, shouldValidate: true }); setSelectedClient(null); setClientSearch(""); setShowClientResults(false); };
  const initiators = withCurrent(users, project?.initiator); const managers = withCurrent(users, project?.manager);
  const practices = withCurrent(practicesQuery.data?.items || [], project?.practice); const stages = withCurrent(stagesQuery.data?.items || [], project?.stage);
  const changePractice = (nextId) => { if (nextId === practiceId) return; if (tagIds.length) setPendingPractice(nextId); else setValue("practice_id", nextId, { shouldDirty: true, shouldValidate: true }); };
  const confirmPractice = () => { setValue("practice_id", pendingPractice, { shouldDirty: true, shouldValidate: true }); setValue("tag_ids", [], { shouldDirty: true, shouldValidate: true }); setPendingPractice(null); };
  return <form className="space-y-4" noValidate onSubmit={handleSubmit(submit)}><Field label="Назва проєкту" error={errors.name?.message}><Input autoFocus required {...register("name")} /></Field>
    <Field label="Клієнт" error={errors.client_id?.message}><input type="hidden" {...register("client_id")} /><div className="relative"><Search className="absolute left-3 top-3.5 size-4 text-copy-faint" /><Input className="pl-10 pr-10" value={clientSearch} onFocus={() => setShowClientResults(true)} onBlur={() => setShowClientResults(false)} onChange={(event) => { setClientSearch(event.target.value); setShowClientResults(true);  }} placeholder="Пошук за назвою, email або телефоном" autoComplete="off" />{(clientSearch || selectedClientId) && <button type="button" aria-label="Очистити клієнта" className="absolute right-2 top-2 grid size-8 place-items-center rounded-lg text-copy-faint hover:bg-canvas-soft hover:text-ink" onClick={clearClient}><X className="size-4" /></button>}{showClientResults && <div className="crm-suggestions absolute inset-x-0 top-[calc(100%+6px)] z-30 max-h-56 overflow-y-auto rounded-xl border border-outline bg-surface p-1.5 shadow-xl">{clientsQuery.isFetching ? <p className="px-3 py-3 text-xs text-copy-muted">Шукаємо клієнтів…</p> : clientsQuery.isError ? <p className="px-3 py-3 text-xs text-danger">Не вдалося завантажити клієнтів</p> : !clients.length ? <p className="px-3 py-3 text-xs text-copy-muted">Клієнтів не знайдено</p> : clients.map((item) => <button type="button" key={item.id} className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left hover:bg-canvas-soft" onMouseDown={(event) => event.preventDefault()} onClick={() => chooseClient(item)}><span className="min-w-0"><b className="block truncate text-sm">{item.name}</b><small className="block truncate text-copy-faint">{[item.email, item.phone].filter(Boolean).join(" · ") || "Контактні дані не вказано"}</small></span>{selectedClientId === item.id && <Check className="size-4 shrink-0 text-lime-dark" />}</button>)}</div>}</div>{selectedClientId && selectedClient && <div className="mt-2 flex items-center gap-2 rounded-lg bg-lime-soft px-3 py-2 text-xs"><Check className="size-3.5" /><span>Обрано: <b>{selectedClient.name}</b></span></div>}</Field>
    <div className="grid gap-4 sm:grid-cols-2"><Field label="Ініціатор проєкту" error={errors.initiator_id?.message}><Select {...register("initiator_id")}><option value="">Не призначено</option>{initiators.map((item) => <option key={item.id} value={item.id}>{projectEmployeeLabel(item)}</option>)}</Select></Field><Field label="Керівник проєкту" error={errors.manager_id?.message}><Select {...register("manager_id")}><option value="">Не призначено</option>{managers.map((item) => <option key={item.id} value={item.id}>{projectEmployeeLabel(item)}</option>)}</Select></Field></div>
    <Field label="Практика" error={errors.practice_id?.message}><input type="hidden" {...register("practice_id")} /><Select aria-label="Практика" value={practiceId} onChange={(event) => changePractice(event.target.value)}><option value="">Не обрано</option>{practices.map((item) => <option key={item.id} value={item.id}>{[item.code, item.name].filter(Boolean).join(". ")}{item.is_active === false ? " (Неактивна)" : ""}</option>)}</Select></Field>
    <Field label="Теги" error={errors.tag_ids?.message}><PracticeTagsMultiSelect tags={availableTags} value={tagIds} disabled={!practiceId} isLoading={tagsQuery.isFetching} onChange={(value) => setValue("tag_ids", value, { shouldDirty: true, shouldValidate: true })} /></Field>
    <Field label="Стадія" error={errors.stage_id?.message}><Select {...register("stage_id")}><option value="">Не обрано</option>{stages.map((item) => <option key={item.id} value={item.id}>{item.name}{item.is_active === false ? " (неактивна)" : ""}</option>)}</Select></Field>
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <Field label="Дата початку" error={errors.start_date?.message}><Input type="date" {...register("start_date")} /></Field>
        {startDate && <Button variant="ghost" onClick={() => clearDate("start_date")}>Очистити дату початку</Button>}
      </div>
      <div>
        <Field label="Дата завершення" error={errors.end_date?.message}><Input type="date" {...register("end_date")} /></Field>
        {endDate && <Button variant="ghost" onClick={() => clearDate("end_date")}>Очистити дату завершення</Button>}
      </div>
    </div>
    {!project && <Field label="Статус" error={errors.status?.message}><Select {...register("status")}>{PROJECT_STATUS_OPTIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</Select></Field>}
    <Field label="Опис" error={errors.description?.message}><textarea className="min-h-24 w-full rounded-xl border border-outline bg-surface px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-ink/20" {...register("description")} /></Field>
    <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" className="size-4 accent-ink" {...register("is_billable")} />Оплачуваний проєкт</label>
    <Notice kind="error">{errors.root?.message}</Notice>
    <div className="flex flex-wrap justify-end gap-2"><Button variant="outline" onClick={onCancel}>Скасувати</Button><Button type="submit" disabled={isPending || (project && !isDirty)}>{isPending ? "Зберігаємо…" : submitLabel}</Button></div>
    <ConfirmDialog open={pendingPractice !== null} title="Змінити практику?" description="Обрані теги належать до попередньої практики. При зміні практики їх буде очищено. Продовжити?" confirmLabel="Змінити практику" onConfirm={confirmPractice} onClose={() => setPendingPractice(null)} />
  </form>;
}
