import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useEventTypes } from "@/features/events/hooks/useEvents";
import { localDateTimePayload, toLocalDateTime } from "@/features/events/utils/eventLabels";
import { changedFields, commonPayload, commonSchema, commonValues } from "@/features/work/fields";
import { WorkAssignment, WorkFields, WorkPriority, WorkRelations } from "@/features/work/WorkFields";

const schema = z.object({
  ...commonSchema,
  event_type_id: z.string(),
  responsible_user_id: z.string(),
  starts_at: z.string(),
  ends_at: z.string(),
  priority: z.enum(["", "low", "medium", "high", "urgent"]),
  location: z.string().max(10000),
  description: z.string().max(10000),
});

export function EventForm({ event, initialProject, initialStartsAt, initialEndsAt, onSubmit, onCancel, pending }) {
  const { hasPermission } = useAuth();
  const canAssign = hasPermission("events.assign");
  const canSchedule = !event || hasPermission("events.reschedule");
  const types = useEventTypes();
  const defaults = {
    ...commonValues(event, initialProject),
    event_type_id: event?.event_type_id ?? "",
    responsible_user_id: event?.responsible_user_id ?? "",
    starts_at: event ? toLocalDateTime(event.starts_at) : initialStartsAt || "",
    ends_at: event ? toLocalDateTime(event.ends_at) : initialEndsAt || "",
    priority: event?.priority ?? "",
  };
  const { register, control, handleSubmit, setValue, setError, formState: { errors, dirtyFields } } = useForm({
    resolver: zodResolver(schema), defaultValues: defaults,
  });
  const options = (types.data?.items || []).filter((item) => item.is_active !== false || item.id === defaults.event_type_id);

  async function save(values) {
    const payload = {
      ...commonPayload(values),
      event_type_id: values.event_type_id || null,
      responsible_user_id: values.responsible_user_id || null,
      priority: values.priority || null,
      starts_at: localDateTimePayload(values.starts_at),
      ends_at: localDateTimePayload(values.ends_at),
    };
    for (const field of ["starts_at", "ends_at"]) {
      if ((!event || dirtyFields[field]) && values[field] && !payload[field]) {
        setError(field, { message: "Цей місцевий час відсутній або неоднозначний у Europe/Kyiv" });
        return;
      }
    }
    if (!canAssign) delete payload.responsible_user_id;
    if (!canSchedule) {
      delete payload.starts_at;
      delete payload.ends_at;
    }
    try {
      await onSubmit(event ? changedFields(payload, dirtyFields, { planned_minutes: "duration" }) : payload);
    } catch (error) {
      Object.entries(error.fieldErrors || {}).forEach(([field, message]) => setError(field, { message }));
    }
  }

  return <form className="space-y-4" onSubmit={handleSubmit(save)}>
    <Field label="Назва" error={errors.title?.message}><Input maxLength={255} {...register("title")} /></Field>
    <WorkRelations control={control} setValue={setValue} errors={errors} initialProject={initialProject} entity={event} />
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Тип події" error={errors.event_type_id?.message}><Select {...register("event_type_id")}>
        <option value="">Не зазначено</option>
        {defaults.event_type_id && !options.some((item) => item.id === defaults.event_type_id) && <option value={defaults.event_type_id}>Поточний тип</option>}
        {options.map((item) => <option key={item.id} value={item.id}>{item.name}{item.is_active === false ? " · Неактивний" : ""}</option>)}
      </Select></Field>
      <WorkAssignment id={defaults.responsible_user_id} name="responsible_user_id" label="Відповідальний" allowed={canAssign} register={register} errors={errors} />
      <Field label="Початок події · Europe/Kyiv" error={errors.starts_at?.message}><Input type="datetime-local" step="1" readOnly={!canSchedule} {...register("starts_at")} /></Field>
      <Field label="Завершення події · Europe/Kyiv" error={errors.ends_at?.message}><Input type="datetime-local" step="1" readOnly={!canSchedule} {...register("ends_at")} /></Field>
      <WorkPriority register={register} nullable />
    </div>
    <WorkFields register={register} errors={errors} descriptionLimit={10000} locationLimit={10000} />
    <div className="flex flex-wrap justify-end gap-2">
      <Button type="button" variant="outline" onClick={onCancel}>Скасувати</Button>
      <Button type="submit" disabled={pending}>{pending ? "Зберігаємо…" : event ? "Зберегти" : "Створити подію"}</Button>
    </div>
  </form>;
}
