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
});

export function UserForm({ user, roles = [], canAssignOwner = false, onSubmit, onCancel, isPending, submitLabel = "Зберегти" }) {
  const defaults = { first_name: user?.first_name || "", last_name: user?.last_name || "", email: user?.email || "", role_id: user?.role?.id || user?.role_id || "" };
  const { register, handleSubmit, reset, setError, formState: { errors, isDirty } } = useForm({ resolver: zodResolver(schema), defaultValues: defaults });
  useEffect(() => reset(defaults), [user]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = async (values) => { try { await onSubmit(values); } catch (error) { Object.entries(error.fieldErrors || {}).forEach(([field, message]) => setError(field, { message })); } };
  return <form className="space-y-4" onSubmit={handleSubmit(submit)}>
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Ім’я" error={errors.first_name?.message}><Input autoFocus {...register("first_name")} /></Field>
      <Field label="Прізвище" error={errors.last_name?.message}><Input {...register("last_name")} /></Field>
    </div>
    <Field label="Email" error={errors.email?.message}><Input type="email" autoComplete="email" {...register("email")} /></Field>
    <Field label="Роль" error={errors.role_id?.message}><Select {...register("role_id")}><option value="">Оберіть роль</option>{roles.filter((role) => role.code !== "owner" || canAssignOwner || role.id === defaults.role_id).map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}</Select></Field>
    <div className="flex justify-end gap-3 pt-2"><Button variant="outline" onClick={onCancel}>Скасувати</Button><Button type="submit" disabled={isPending || (user && !isDirty)}>{isPending ? "Зберігаємо…" : submitLabel}</Button></div>
  </form>;
}
