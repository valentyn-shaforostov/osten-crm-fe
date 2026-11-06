import { useState } from "react";
import { BrandLoader } from "@/components/common/BrandLoader";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/field";
import { InvoiceSettingsForm } from "@/features/settings/components/InvoiceSettingsForm";
import { SettingsHeader } from "@/features/settings/components/SettingsNavigation";
import { useInvoiceSettings, useUpdateInvoiceSettings } from "@/features/settings/hooks/useInvoiceSettings";
import { errorMessage } from "@/lib/api-data";

export function InvoiceSettingsPage() {
  const query = useInvoiceSettings(); const mutation = useUpdateInvoiceSettings(); const [notice, setNotice] = useState(null);
  const save = async (data) => { try { const result = await mutation.mutateAsync(data); setNotice({ text: "Налаштування рахунків збережено" }); return result; } catch (error) { setNotice({ kind: "error", text: settingsError(error) }); throw error; } };
  return <section className="mx-auto max-w-6xl space-y-5"><SettingsHeader /><div className="rounded-xl border border-lime-dark/30 bg-lime-soft px-4 py-3 text-sm">Реквізити використовуються для PDF рахунків і актів. Неповні налаштування можна зберегти, але для формування PDF можуть знадобитися додаткові дані.</div><Notice kind={notice?.kind}>{notice?.text}</Notice>{query.isPending ? <BrandLoader label="Завантажуємо налаштування рахунків…" className="min-h-72" /> : query.isError ? <div className="rounded-[18px] border border-outline bg-surface p-12 text-center"><p className="text-danger">{settingsError(query.error)}</p><Button className="mt-4" variant="outline" onClick={() => query.refetch()}>Спробувати ще раз</Button></div> : <InvoiceSettingsForm settings={query.data} isPending={mutation.isPending} onSubmit={save} />}</section>;
}
function settingsError(error) { if (error?.status === 403) return "У вас немає доступу до налаштувань рахунків"; if (error?.status === 409) return "Налаштування рахунків тимчасово недоступні. Зверніться до адміністратора системи"; if (error?.status === 422) return "Перевірте правильність заповнення реквізитів"; return errorMessage(error, "Не вдалося завантажити налаштування рахунків"); }
