import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { formToSettings, invoiceSettingsSchema, settingsToForm } from "@/features/settings/utils/invoiceSettingsValidation";

const currencies = [{ code: "UAH", label: "гривня" }, { code: "USD", label: "долар США" }, { code: "EUR", label: "євро" }];
export function InvoiceSettingsForm({ settings, isPending, onSubmit }) {
  const defaults = settingsToForm(settings);
  const { register, handleSubmit, reset, setError, formState: { errors, isDirty } } = useForm({ resolver: zodResolver(invoiceSettingsSchema), defaultValues: defaults });
  useEffect(() => { if (!isDirty) reset(settingsToForm(settings)); }, [settings, isDirty, reset]);
  const save = async (values) => { try { const saved = await onSubmit(formToSettings(values)); reset(settingsToForm(saved)); } catch (error) { Object.entries(error.fieldErrors || {}).forEach(([field, message]) => setError(field, { message })); } };
  return <form className="space-y-5" noValidate onSubmit={handleSubmit(save)}>
    <SettingsSection title="Реквізити виконавця"><div className="grid gap-4 sm:grid-cols-2"><Field label="Найменування виконавця" error={errors.issuer_name?.message}><Input {...register("issuer_name")} /></Field><Field label="Код ЄДРПОУ / РНОКПП" error={errors.issuer_code?.message}><Input inputMode="numeric" {...register("issuer_code")} /></Field><Field label="Адреса" error={errors.issuer_address?.message} className="sm:col-span-2"><Textarea {...register("issuer_address")} /></Field><Field label="Телефон" error={errors.issuer_phone?.message}><Input type="tel" {...register("issuer_phone")} /></Field><Field label="Email" error={errors.issuer_email?.message}><Input type="email" {...register("issuer_email")} /></Field></div></SettingsSection>
    <SettingsSection title="Банківські реквізити"><div className="grid gap-4 lg:grid-cols-3">{currencies.map(({ code, label }) => <Field key={code} label={`IBAN — ${label} (${code})`} error={errors[`iban_${code}`]?.message}><Input autoCapitalize="characters" spellCheck={false} placeholder={`${code}…`} {...register(`iban_${code}`)} /></Field>)}</div></SettingsSection>
    <SettingsSection title="Підписант"><p className="mb-4 text-sm text-copy-muted">Зазначайте лише фактичного підписанта та підставу його повноважень.</p><div className="grid gap-4 sm:grid-cols-2"><Field label="ПІБ підписанта" error={errors.signatory?.message}><Input {...register("signatory")} /></Field><Field label="Посада підписанта" error={errors.signatory_position?.message}><Input {...register("signatory_position")} /></Field><Field label="Підстава повноважень" error={errors.signatory_authority?.message} className="sm:col-span-2"><Textarea {...register("signatory_authority")} /></Field></div></SettingsSection>
    <details className="rounded-[18px] border border-outline bg-surface"><summary className="cursor-pointer p-5 font-bold">Додаткові реквізити</summary><div className="space-y-4 border-t border-outline p-5"><Field label="Вільні реквізити виконавця" error={errors.issuer_details?.message}><Textarea className="min-h-32" {...register("issuer_details")} /></Field><div className="grid gap-4 lg:grid-cols-3">{currencies.map(({ code }) => <Field key={code} label={`Платіжні реквізити — ${code}`} error={errors[`payment_${code}`]?.message}><Textarea {...register(`payment_${code}`)} /></Field>)}</div></div></details>
    <div className="flex flex-wrap justify-end gap-2"><Button variant="outline" disabled={!isDirty || isPending} onClick={() => reset(defaults)}>Скасувати зміни</Button><Button type="submit" disabled={!isDirty || isPending}>{isPending ? "Зберігаємо…" : "Зберегти налаштування"}</Button></div>
  </form>;
}
function SettingsSection({ title, children }) { return <section className="rounded-[18px] border border-outline bg-surface p-5"><h2 className="mb-4 text-lg font-bold">{title}</h2>{children}</section>; }
function Textarea({ className = "", ...props }) { return <textarea className={`min-h-24 w-full rounded-xl border border-outline bg-surface px-4 py-3 text-sm outline-none focus:border-ink ${className}`} {...props} />; }
