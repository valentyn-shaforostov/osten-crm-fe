import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { closeUkrainianOperatorCode, contactSchema, DEFAULT_PHONE_PREFIX, emptyToNull } from "@/features/clients/utils/clientValidation";

export function ClientContactForm({ contact, onSubmit, onCancel, isPending }) {
  const defaults = { full_name: contact?.full_name || "", position: contact?.position || "", email: contact?.email || "", phone: contact?.phone || DEFAULT_PHONE_PREFIX, notes: contact?.notes || "", is_primary: Boolean(contact?.is_primary) };
  const { register, handleSubmit, reset, setError, formState: { errors, isDirty } } = useForm({ resolver: zodResolver(contactSchema), defaultValues: defaults });
  const phoneField = register("phone");
  useEffect(() => reset(defaults), [contact]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = async (values) => { try { await onSubmit(emptyToNull(values)); } catch (error) { Object.entries(error.fieldErrors || {}).forEach(([field, message]) => setError(field, { message })); } };
  return <form className="space-y-4" onSubmit={handleSubmit(submit)}><Field label="ПІБ" error={errors.full_name?.message}><Input autoFocus {...register("full_name")} /></Field><Field label="Посада" error={errors.position?.message}><Input {...register("position")} /></Field><div className="grid gap-4 sm:grid-cols-2"><Field label="Email" error={errors.email?.message}><Input type="email" {...register("email")} /></Field><Field label="Телефон" error={errors.phone?.message}><Input type="tel" inputMode="tel" placeholder="+38 (0__) ___-__-__" {...phoneField} onChange={(event) => { const deleting = event.nativeEvent?.inputType?.startsWith("delete"); event.target.value = closeUkrainianOperatorCode(event.target.value, deleting); phoneField.onChange(event); }} /></Field></div><Field label="Примітки" error={errors.notes?.message}><textarea className="min-h-24 w-full rounded-xl border border-outline bg-surface px-4 py-3 text-sm outline-none focus:border-ink" {...register("notes")} /></Field><label className="flex items-center gap-3 text-sm font-semibold"><input type="checkbox" className="size-4 accent-ink" {...register("is_primary")} />Основна контактна особа</label><div className="flex justify-end gap-3 pt-2"><Button variant="outline" onClick={onCancel}>Скасувати</Button><Button type="submit" disabled={isPending || (contact && !isDirty)}>{isPending ? "Зберігаємо…" : "Зберегти"}</Button></div></form>;
}
