import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ClientResponsibleSelect } from "@/features/clients/components/ClientResponsibleSelect";
import { CLIENT_TYPE_OPTIONS } from "@/features/clients/constants/clientTypes";
import { clientSchema, closeUkrainianOperatorCode, DEFAULT_PHONE_PREFIX, emptyToNull } from "@/features/clients/utils/clientValidation";

export function ClientForm({ client, users = [], onSubmit, onCancel, isPending, submitLabel = "Зберегти" }) {
  const defaults = { client_type: client?.client_type || "", name: client?.name || "", email: client?.email || "", phone: client?.phone || DEFAULT_PHONE_PREFIX, responsible_user_id: client?.responsible_user_id || client?.responsible_user?.id || "", notes: client?.notes || "" };
  const { register, handleSubmit, reset, setError, formState: { errors, isDirty } } = useForm({ resolver: zodResolver(clientSchema), defaultValues: defaults });
  const phoneField = register("phone");
  useEffect(() => reset(defaults), [client]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = async (values) => { try { await onSubmit(emptyToNull(values)); } catch (error) { Object.entries(error.fieldErrors || {}).forEach(([field, message]) => setError(field, { message })); } };
  return <form className="space-y-4" onSubmit={handleSubmit(submit)}>
    <Field label="Тип клієнта" error={errors.client_type?.message}><Select autoFocus {...register("client_type")}><option value="">Оберіть тип</option>{CLIENT_TYPE_OPTIONS.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}</Select></Field>
    <Field label="ПІБ / Найменування" error={errors.name?.message}><Input {...register("name")} /></Field>
    <div className="grid gap-4 sm:grid-cols-2"><Field label="Email" error={errors.email?.message}><Input type="email" {...register("email")} /></Field><Field label="Телефон" error={errors.phone?.message}><Input type="tel" inputMode="tel" placeholder="+38 (0__) ___-__-__" {...phoneField} onChange={(event) => { const deleting = event.nativeEvent?.inputType?.startsWith("delete"); event.target.value = closeUkrainianOperatorCode(event.target.value, deleting); phoneField.onChange(event); }} /></Field></div>
    <Field label="Відповідальний співробітник" error={errors.responsible_user_id?.message}><ClientResponsibleSelect users={users} currentUser={client?.responsible_user} {...register("responsible_user_id")} /></Field>
    <Field label="Нотатки" error={errors.notes?.message}><textarea className="min-h-28 w-full resize-y rounded-xl border border-outline bg-surface px-4 py-3 text-sm outline-none focus:border-ink" {...register("notes")} /></Field>
    <div className="flex justify-end gap-3 pt-2"><Button variant="outline" onClick={onCancel}>Скасувати</Button><Button type="submit" disabled={isPending || (client && !isDirty)}>{isPending ? "Зберігаємо…" : submitLabel}</Button></div>
  </form>;
}
