import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const schema = z.object({
  first_name: z.string().trim().min(1, "Вкажіть ім’я").max(100),
  last_name: z.string().trim().min(1, "Вкажіть прізвище").max(100),
  email: z.email("Вкажіть коректний email"),
  role_id: z.string().min(1, "Оберіть роль"),
  work_target_hours: z.coerce.number().int().min(0, "Не менше 0").max(24, "Не більше 24 годин"),
  work_target_minutes: z.coerce.number().int().min(0, "Не менше 0").max(59, "Не більше 59 хвилин"),
});

export function UserForm({ user, roles = [], canAssignOwner = false, onSubmit, onCancel, isPending, submitLabel = "Зберегти" }) {
  const target = user?.daily_work_target_minutes;
  const defaults = { first_name: user?.first_name || "", last_name: user?.last_name || "", email: user?.email || "", role_id: user?.role?.id || user?.role_id || "", work_target_hours: target == null ? 0 : Math.floor(target / 60), work_target_minutes: target == null ? 0 : target % 60 };
  const { register, handleSubmit, reset, setError, formState: { errors, isDirty } } = useForm({ resolver: zodResolver(schema), defaultValues: defaults });
  useEffect(() => reset(defaults), [user]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = async ({ work_target_hours, work_target_minutes, ...values }) => { try { const total = work_target_hours * 60 + work_target_minutes; await onSubmit({ ...values, daily_work_target_minutes: total || null }); } catch (error) { Object.entries(error.fieldErrors || {}).forEach(([field, message]) => setError(field, { message })); } };
  return <form className="space-y-4" onSubmit={handleSubmit(submit)}>
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Ім’я та по батькові" error={errors.first_name?.message}><Input autoFocus {...register("first_name")} /></Field>
      <Field label="Прізвище" error={errors.last_name?.message}><Input {...register("last_name")} /></Field>
    </div>
    <Field label="Email" error={errors.email?.message}><Input type="email" autoComplete="email" {...register("email")} /></Field>
    <Field label="Роль" error={errors.role_id?.message}><Select {...register("role_id")}><option value="">Оберіть роль</option>{roles.filter((role) => role.code !== "owner" || canAssignOwner || role.id === defaults.role_id).map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}</Select></Field>
    <fieldset className="rounded-xl border border-outline p-3"><legend className="px-1 text-sm font-bold">Денна ціль робочого часу</legend><div className="grid grid-cols-2 gap-3"><Field label="Години" error={errors.work_target_hours?.message}><Input type="number" min="0" max="24" {...register("work_target_hours")} /></Field><Field label="Хвилини" error={errors.work_target_minutes?.message}><Input type="number" min="0" max="59" {...register("work_target_minutes")} /></Field></div><p className="mt-2 text-xs text-copy-muted">Залиште 0 год 0 хв, щоб не встановлювати ціль.</p></fieldset>
    <div className="flex justify-end gap-3 pt-2"><Button variant="outline" onClick={onCancel}>Скасувати</Button><Button type="submit" disabled={isPending || (user && !isDirty)}>{isPending ? "Зберігаємо…" : submitLabel}</Button></div>
  </form>;
}
