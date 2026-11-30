import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useClients } from "@/features/clients/hooks/useClients";
import { useEventTypes } from "@/features/events/hooks/useEvents";
import {
  localDateTimePayload,
  toLocalDateTime,
} from "@/features/events/utils/eventLabels";
import { useProjects } from "@/features/projects/hooks/useProjects";
import { useUsers } from "@/features/users/hooks/useUsers";

const schema = z
  .object({
    title: z.string().trim().min(1, "Вкажіть назву").max(255),
    event_type_id: z.string().uuid("Оберіть тип події"),
    project_id: z.string().min(1, "Оберіть проєкт"),
    responsible_user_id: z.string().min(1, "Оберіть відповідального"),
    starts_at: z.string().min(1, "Вкажіть дату та час початку"),
    ends_at: z.string(),
    location: z.string().max(10000),
    description: z.string().max(10000),
  })
  .refine((v) => !v.ends_at || new Date(v.ends_at) > new Date(v.starts_at), {
    path: ["ends_at"],
    message: "Завершення має бути пізніше за початок",
  });

const createSchema = schema.refine((value) => Boolean(value.ends_at), {
  path: ["ends_at"],
  message: "Вкажіть час завершення",
});

const TIME_OPTIONS = Array.from({ length: 96 }, (_, index) => {
  const hours = String(Math.floor(index / 4)).padStart(2, "0");
  const minutes = String((index % 4) * 15).padStart(2, "0");
  return `${hours}:${minutes}`;
});

function todayLocalDate() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}

function oneHourAfter(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  date.setHours(date.getHours() + 1);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

function TimeSelect({ label, value, disabled, onChange }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  useEffect(() => {
    const close = (event) => {
      if (!root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <div ref={root} className="relative h-12 min-w-0 bg-canvas-soft">
      <button
        type="button"
        className="flex h-full w-full items-center justify-between gap-1 px-3 text-sm font-semibold disabled:opacity-60"
        aria-label={label}
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
      >
        <span>{value || "--:--"}</span>
        <ChevronDown className="size-4 text-copy-muted" />
      </button>
      {open && (
        <div
          className="crm-suggestions absolute left-0 top-[calc(100%+4px)] z-50 max-h-[22.5rem] w-full min-w-28 overflow-y-auto rounded-lg border border-outline bg-surface p-1 shadow-xl"
          onPointerDown={(event) => event.stopPropagation()}
        >
          {TIME_OPTIONS.map((time) => (
            <button
              type="button"
              key={time}
              className={`block h-9 w-full rounded-md px-3 text-left text-sm hover:bg-canvas-soft ${time === value ? "bg-canvas-soft font-bold" : ""}`}
              onPointerDown={(event) => {
                event.preventDefault();
                event.stopPropagation();
                onChange(time);
                setOpen(false);
              }}
              onClick={() => {
                onChange(time);
                setOpen(false);
              }}
            >
              {time}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function DateTimeRangeInputs({ register, control, setValue }) {
  const startsAt = useWatch({ control, name: "starts_at" }) || "";
  const endsAt = useWatch({ control, name: "ends_at" }) || "";
  const date = startsAt.slice(0, 10);
  const startTime = startsAt.slice(11, 16);
  const endTime = endsAt.slice(11, 16);
  const update = (name, nextDate, nextTime) => {
    setValue(name, nextDate && nextTime ? `${nextDate}T${nextTime}` : "", {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: true,
    });
  };
  const changeDate = (nextDate) => {
    update("starts_at", nextDate, startTime || "09:00");
    update("ends_at", nextDate, endTime || "10:00");
  };

  return (
    <div className="grid grid-cols-[minmax(10rem,1fr)_7.5rem_auto_7.5rem] items-center rounded-xl border border-outline bg-surface transition focus-within:border-ink focus-within:ring-2 focus-within:ring-ink/8">
      <input type="hidden" {...register("starts_at")} />
      <input type="hidden" {...register("ends_at")} />
      <Input
        className="min-w-0 flex-1 rounded-none border-0 bg-transparent focus:border-0 focus:ring-0"
        type="date"
        aria-label="Дата події"
        value={date}
        onChange={(event) => changeDate(event.target.value)}
      />
      <div className="border-l border-outline">
      <TimeSelect
        label="Час початку"
        value={startTime}
        disabled={!date}
        onChange={(time) => update("starts_at", date, time)}
      />
      </div>
      <span className="px-2 text-copy-muted" aria-hidden="true">–</span>
      <TimeSelect
        label="Час завершення"
        value={endTime}
        disabled={!date}
        onChange={(time) => update("ends_at", date, time)}
      />
    </div>
  );
}

export function EventForm({
  event,
  initialProject,
  initialStartsAt,
  initialEndsAt,
  onSubmit,
  onCancel,
  pending,
}) {
  const { user, hasPermission } = useAuth();
  const lockedProject = event || initialProject;
  const initialClient = initialProject?.client || null;
  const [selectedClient, setSelectedClient] = useState(initialClient);
  const [clientSearch, setClientSearch] = useState(initialClient?.name || "");
  const [debouncedClientSearch, setDebouncedClientSearch] = useState("");
  const [showClientResults, setShowClientResults] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedClientSearch(clientSearch.trim()),
      350,
    );
    return () => window.clearTimeout(timer);
  }, [clientSearch]);
  const clients = useClients(
    {
      search: debouncedClientSearch || undefined,
      page: 1,
      page_size: 50,
      is_archived: false,
      sort: "name",
      order: "asc",
    },
    { enabled: !lockedProject },
  );
  const projects = useProjects({
    page: 1,
    page_size: 100,
    is_archived: false,
    sort: "name",
    order: "asc",
    ...(selectedClient?.id ? { client_id: selectedClient.id } : {}),
  });
  const users = useUsers({ page: 1, page_size: 100, is_active: true });
  const types = useEventTypes();
  const defaults = useMemo(
    () => {
      const today = todayLocalDate();
      return {
        title: event?.title || "",
        event_type_id: String(event?.event_type_id || event?.event_type?.id || event?.event_type || ""),
        project_id: String(initialProject?.id || event?.project_id || event?.project?.id || ""),
        responsible_user_id: String(event?.responsible_user_id || user?.id || ""),
        starts_at: event ? toLocalDateTime(event.starts_at) : initialStartsAt || `${today}T09:00`,
        ends_at: event
          ? toLocalDateTime(event.ends_at)
          : initialEndsAt || oneHourAfter(initialStartsAt || `${today}T09:00`),
        location: event?.location || "",
        description: event?.description || "",
      };
    },
    [event, initialProject, initialStartsAt, initialEndsAt, user?.id],
  );
  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    clearErrors,
    formState: { errors },
  } = useForm({ resolver: zodResolver(event ? schema : createSchema), defaultValues: defaults });
  useEffect(() => reset(defaults), [defaults, reset]);
  const projectId = useWatch({ control, name: "project_id" });
  const project =
    (projects.data?.items || []).find(
      (item) => String(item.id) === projectId,
    ) || initialProject || event?.project;
  const loadedProjects = projects.data?.items || [];
  const projectOptions = project?.id && !loadedProjects.some((item) => String(item.id) === String(project.id))
    ? [project, ...loadedProjects]
    : loadedProjects;
  const projectField = register("project_id");
  const chooseClient = (client) => {
    setSelectedClient(client);
    setClientSearch(client.name);
    setValue("project_id", "", { shouldDirty: true, shouldValidate: true });
    setShowClientResults(false);
  };
  const clearClient = () => {
    setSelectedClient(null);
    setClientSearch("");
    setValue("project_id", "", { shouldDirty: true, shouldValidate: true });
    setShowClientResults(true);
  };
  const save = (v) =>
    onSubmit({
      title: v.title.trim(),
      event_type_id: v.event_type_id,
      ...(!event
        ? {
            project_id: v.project_id,
            responsible_user_id: v.responsible_user_id,
            starts_at: localDateTimePayload(v.starts_at),
            ends_at: localDateTimePayload(v.ends_at),
          }
        : {}),
      location: v.location.trim() || null,
      description: v.description.trim() || null,
    });
  return (
    <form className="space-y-4" onSubmit={handleSubmit(save)}>
      <Field label="Назва" error={errors.title?.message}>
        <Input placeholder="Введіть назву події" {...register("title")} />
      </Field>
      <Field label="Клієнт">
        {lockedProject ? (
          <Input
            disabled
            value={
              project?.client?.name ||
              project?.client_name ||
              "Клієнта не визначено"
            }
          />
        ) : (
          <div className="relative">
            <Search className="absolute left-3 top-3.5 size-4 text-copy-faint" />
            <Input
              className="pl-10 pr-10"
              value={clientSearch}
              onFocus={() => setShowClientResults(true)}
              onChange={(e) => {
                setClientSearch(e.target.value);
                setShowClientResults(true);
                if (selectedClient) {
                  setSelectedClient(null);
                  setValue("project_id", "", { shouldDirty: true });
                }
              }}
              placeholder="Пошук за назвою, email або телефоном"
              autoComplete="off"
            />
            {(clientSearch || selectedClient) && (
              <button
                type="button"
                aria-label="Очистити клієнта"
                className="absolute right-2 top-2 grid size-8 place-items-center rounded-lg text-copy-faint hover:bg-canvas-soft hover:text-ink"
                onClick={clearClient}
              >
                <X className="size-4" />
              </button>
            )}
            {showClientResults && (
              <div className="crm-suggestions absolute inset-x-0 top-[calc(100%+6px)] z-30 max-h-56 overflow-y-auto rounded-xl border border-outline bg-surface p-1.5 shadow-xl">
                {clients.isFetching ? (
                  <p className="px-3 py-3 text-xs text-copy-muted">
                    Шукаємо клієнтів…
                  </p>
                ) : clients.isError ? (
                  <p className="px-3 py-3 text-xs text-danger">
                    Не вдалося завантажити клієнтів
                  </p>
                ) : !(clients.data?.items || []).length ? (
                  <p className="px-3 py-3 text-xs text-copy-muted">
                    Клієнтів не знайдено
                  </p>
                ) : (
                  clients.data.items.map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left hover:bg-canvas-soft"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => chooseClient(item)}
                    >
                      <span className="min-w-0">
                        <b className="block truncate text-sm">{item.name}</b>
                        <small className="block truncate text-copy-faint">
                          {[item.email, item.phone]
                            .filter(Boolean)
                            .join(" · ") || "Контактні дані не вказано"}
                        </small>
                      </span>
                      {String(selectedClient?.id) === String(item.id) && (
                        <Check className="size-4 shrink-0 text-lime-dark" />
                      )}
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        )}
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Тип події" error={errors.event_type_id?.message}>
          <select
            className="h-11 w-full rounded-xl border border-outline bg-surface px-3 text-sm"
            {...register("event_type_id")}
          >
            <option value="">Оберіть тип</option>
            {(types.data?.items || [])
              .filter(
                (type) =>
                  type.is_active !== false || String(type.id) === String(event?.event_type_id || event?.event_type?.id || event?.event_type),
              )
              .map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                  {type.is_active === false ? " (Неактивний)" : ""}
                </option>
              ))}
          </select>
        </Field>
        <Field label="Проєкт" error={errors.project_id?.message}>
          <select
            disabled={Boolean(lockedProject) || !selectedClient}
            className="h-11 w-full rounded-xl border border-outline bg-surface px-3 text-sm disabled:opacity-70"
            {...projectField}
            onChange={(event) => {
              projectField.onChange(event);
              if (event.target.value) clearErrors("project_id");
            }}
          >
            <option value="">
              {selectedClient || lockedProject
                ? "Оберіть проєкт"
                : "Спочатку оберіть клієнта"}
            </option>
            {projectOptions.map((item) => (
              <option key={item.id} value={item.id}>
                {[item.project_number, item.name].filter(Boolean).join(" · ")}
              </option>
            ))}
          </select>
        </Field>
      </div>
      {!event && (
        <>
          <Field
            label="Відповідальний"
            error={errors.responsible_user_id?.message}
          >
            <select
              disabled={!hasPermission("events.assign")}
              className="h-11 w-full rounded-xl border border-outline bg-surface px-3 text-sm disabled:opacity-70"
              {...register("responsible_user_id")}
            >
              {(users.data?.items || []).map((person) => (
                <option key={person.id} value={person.id}>
                  {[person.last_name, person.first_name]
                    .filter(Boolean)
                    .join(" ") || person.email}
                </option>
              ))}
            </select>
          </Field>
          <Field
            label="Дата та час події"
            error={errors.starts_at?.message || errors.ends_at?.message}
          >
            <DateTimeRangeInputs
              register={register}
              control={control}
              setValue={setValue}
            />
          </Field>
        </>
      )}
      <Field label="Місце проведення" error={errors.location?.message}>
        <Input {...register("location")} />
      </Field>
      <Field label="Опис" error={errors.description?.message}>
        <textarea
          className="min-h-28 w-full rounded-xl border border-outline bg-surface p-3 text-sm"
          {...register("description")}
        />
      </Field>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Скасувати
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Зберігаємо…" : event ? "Зберегти" : "Створити подію"}
        </Button>
      </div>
    </form>
  );
}
