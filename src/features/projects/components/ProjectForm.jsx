import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { Check, Search, X } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useClients } from "@/features/clients/hooks/useClients";
import { useProjectCatalog } from "@/features/projects/hooks/useProjectCatalogs";
import { PROJECT_STATUS_OPTIONS, personName } from "@/features/projects/utils/projectLabels";
import { projectPayload, projectSchema } from "@/features/projects/utils/projectValidation";
import { useUsers } from "@/features/users/hooks/useUsers";

function withCurrent(items, current) { return current?.id && !items.some((item) => item.id === current.id) ? [...items, current] : items; }

export function ProjectForm({ project, onSubmit, onCancel, isPending, submitLabel = "Зберегти" }) {
  const [clientSearch, setClientSearch] = useState("");
  const [debouncedClientSearch, setDebouncedClientSearch] = useState("");
  const [showClientResults, setShowClientResults] = useState(false);
  const [selectedClient, setSelectedClient] = useState(project?.client || null);
  useEffect(() => { const timer = window.setTimeout(() => setDebouncedClientSearch(clientSearch), 350); return () => window.clearTimeout(timer); }, [clientSearch]);
  const clientsQuery = useClients({ search: debouncedClientSearch, is_archived: false, page: 1, page_size: 50, sort: "name", order: "asc" });
  const usersQuery = useUsers({ is_active: true, page: 1, page_size: 100, sort: "last_name", order: "asc" });
  const practicesQuery = useProjectCatalog("practices", { is_active: true, page_size: 100 }); const stagesQuery = useProjectCatalog("stages", { is_active: true, page_size: 100 });
  const defaults = { name: project?.name || "", client_id: project?.client_id || project?.client?.id || "", initiator_id: project?.initiator_id || project?.initiator?.id || "", manager_id: project?.manager_id || project?.manager?.id || "", practice_id: project?.practice_id || project?.practice?.id || "", stage_id: project?.stage_id || project?.stage?.id || "", start_date: project?.start_date?.slice(0, 10) || "", end_date: project?.end_date?.slice(0, 10) || "", description: project?.description || "", is_billable: Boolean(project?.is_billable), status: project?.status || "new" };
  const { register, handleSubmit, reset, setError, setValue, control, formState: { errors, isDirty } } = useForm({ resolver: zodResolver(projectSchema), defaultValues: defaults });
  useEffect(() => reset(defaults), [project]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = async (values) => { try { await onSubmit(projectPayload(values)); } catch (error) { Object.entries(error.fieldErrors || {}).forEach(([field, message]) => setError(field, { message })); } };
  const clients = withCurrent(clientsQuery.data?.items || [], project?.client); const users = usersQuery.data?.items || [];
  const selectedClientId = useWatch({ control, name: "client_id" });
  const chooseClient = (client) => { setValue("client_id", client.id, { shouldDirty: true, shouldValidate: true }); setSelectedClient(client); setClientSearch(client.name); setShowClientResults(false); };
  const clearClient = () => { setValue("client_id", "", { shouldDirty: true, shouldValidate: true }); setSelectedClient(null); setClientSearch(""); setShowClientResults(true); };
  const initiators = withCurrent(users, project?.initiator); const managers = withCurrent(users, project?.manager);
  const practices = withCurrent(practicesQuery.data?.items || [], project?.practice); const stages = withCurrent(stagesQuery.data?.items || [], project?.stage);
  return <form className="space-y-4" onSubmit={handleSubmit(submit)}><Field label="Назва проєкту" error={errors.name?.message}><Input autoFocus {...register("name")} /></Field>
    <Field label="Клієнт" error={errors.client_id?.message}><input type="hidden" {...register("client_id")} /><div className="relative"><Search className="absolute left-3 top-3.5 size-4 text-copy-faint" /><Input className="pl-10 pr-10" value={clientSearch} onFocus={() => setShowClientResults(true)} onChange={(event) => { setClientSearch(event.target.value); setShowClientResults(true); if (selectedClientId) { setValue("client_id", "", { shouldDirty: true }); setSelectedClient(null); } }} placeholder="Пошук за назвою, email або телефоном" autoComplete="off" />{(clientSearch || selectedClientId) && <button type="button" aria-label="Очистити клієнта" className="absolute right-2 top-2 grid size-8 place-items-center rounded-lg text-copy-faint hover:bg-canvas-soft hover:text-ink" onClick={clearClient}><X className="size-4" /></button>}{showClientResults && <div className="absolute inset-x-0 top-[calc(100%+6px)] z-30 max-h-56 overflow-y-auto rounded-xl border border-outline bg-surface p-1.5 shadow-xl">{clientsQuery.isFetching ? <p className="px-3 py-3 text-xs text-copy-muted">Шукаємо клієнтів…</p> : clientsQuery.isError ? <p className="px-3 py-3 text-xs text-danger">Не вдалося завантажити клієнтів</p> : !clients.length ? <p className="px-3 py-3 text-xs text-copy-muted">Клієнтів не знайдено</p> : clients.map((item) => <button type="button" key={item.id} className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left hover:bg-canvas-soft" onMouseDown={(event) => event.preventDefault()} onClick={() => chooseClient(item)}><span className="min-w-0"><b className="block truncate text-sm">{item.name}</b><small className="block truncate text-copy-faint">{[item.email, item.phone].filter(Boolean).join(" · ") || "Контактні дані не вказано"}</small></span>{selectedClientId === item.id && <Check className="size-4 shrink-0 text-lime-dark" />}</button>)}</div>}</div>{selectedClientId && selectedClient && <div className="mt-2 flex items-center gap-2 rounded-lg bg-lime-soft px-3 py-2 text-xs"><Check className="size-3.5" /><span>Обрано: <b>{selectedClient.name}</b></span></div>}</Field>
    <div className="grid gap-4 sm:grid-cols-2"><Field label="Ініціатор" error={errors.initiator_id?.message}><Select {...register("initiator_id")}><option value="">Оберіть ініціатора</option>{initiators.map((item) => <option key={item.id} value={item.id}>{personName(item)}{item.is_active === false ? " (неактивний)" : ""}</option>)}</Select></Field><Field label="Керівник проєкту" error={errors.manager_id?.message}><Select {...register("manager_id")}><option value="">Оберіть керівника</option>{managers.map((item) => <option key={item.id} value={item.id}>{personName(item)}{item.is_active === false ? " (неактивний)" : ""}</option>)}</Select></Field></div>
    <div className="grid gap-4 sm:grid-cols-2"><Field label="Практика" error={errors.practice_id?.message}><Select {...register("practice_id")}><option value="">Не обрано</option>{practices.map((item) => <option key={item.id} value={item.id}>{item.name}{item.is_active === false ? " (неактивна)" : ""}</option>)}</Select></Field><Field label="Стадія" error={errors.stage_id?.message}><Select {...register("stage_id")}><option value="">Не обрано</option>{stages.map((item) => <option key={item.id} value={item.id}>{item.name}{item.is_active === false ? " (неактивна)" : ""}</option>)}</Select></Field></div>
    <div className="grid gap-4 sm:grid-cols-2"><Field label="Дата початку" error={errors.start_date?.message}><Input type="date" {...register("start_date")} /></Field><Field label="Дата завершення" error={errors.end_date?.message}><Input type="date" {...register("end_date")} /></Field></div>
    {!project && <Field label="Статус" error={errors.status?.message}><Select {...register("status")}>{PROJECT_STATUS_OPTIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</Select></Field>}
    <Field label="Опис" error={errors.description?.message}><textarea className="min-h-24 w-full rounded-xl border border-outline bg-surface px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-ink/20" {...register("description")} /></Field>
    <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" className="size-4 accent-ink" {...register("is_billable")} />Оплачуваний проєкт</label>
    <div className="flex justify-end gap-2"><Button variant="outline" onClick={onCancel}>Скасувати</Button><Button type="submit" disabled={isPending || (project && !isDirty)}>{isPending ? "Зберігаємо…" : submitLabel}</Button></div>
  </form>;
}
