import { ExportButton } from "@/features/exports/ExportButton";
import { contactColumns } from "@/features/exports/exportColumns";
import { getClientContacts } from "@/features/clients/api/clients.api";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Modal } from "@/components/ui/modal";
import { Notice } from "@/components/ui/field";
import { BrandLoader } from "@/components/common/BrandLoader";
import { ClientContactForm } from "@/features/clients/components/ClientContactForm";
import { useClientContacts, useClientContactMutations } from "@/features/clients/hooks/useClientContacts";
import { errorMessage } from "@/lib/api-data";

export function ClientContacts({ clientId, canUpdate }) {
  const query = useClientContacts(clientId); const mutations = useClientContactMutations(clientId);
  const [editing, setEditing] = useState(null); const [deleting, setDeleting] = useState(null); const [notice, setNotice] = useState(null);
  const contacts = [...(query.data || [])].sort((first, second) => Number(second.is_primary) - Number(first.is_primary));
  const save = async (data) => { try { if (editing?.id) await mutations.update.mutateAsync({ id: editing.id, data }); else await mutations.create.mutateAsync(data); setNotice({ text: editing?.id ? "Контакт оновлено." : "Контакт додано." }); setEditing(null); } catch (error) { setNotice({ text: errorMessage(error, "Не вдалося зберегти контакт"), kind: "error" }); throw error; } };
  const remove = async () => { try { await mutations.remove.mutateAsync(deleting.id); setNotice({ text: "Контакт видалено." }); setDeleting(null); } catch (error) { setNotice({ text: errorMessage(error, "Не вдалося видалити контакт"), kind: "error" }); setDeleting(null); } };
  return <Card className="p-5 sm:p-6"><div className="flex items-center justify-between gap-4"><div><h2 className="section-title  ">Контактні особи</h2><p className="mt-1 text-sm text-copy-muted">Представники та основний контакт клієнта</p></div>{canUpdate && <Button size="sm" onClick={() => setEditing({})}><Plus className="size-4" />Додати контакт</Button>}</div><div className="mt-4 flex justify-end"><ExportButton loadPage={() => getClientContacts(clientId)} columns={contactColumns} filename="contacts" disabled={query.isPending || query.isError} /></div><div className="mt-4"><Notice kind={notice?.kind}>{notice?.text}</Notice></div>
    {query.isPending ? <BrandLoader label="Завантажуємо контакти…" /> : query.isError ? <div className="py-8 text-center"><p className="text-sm text-danger">{errorMessage(query.error, "Не вдалося завантажити контакти")}</p><Button size="sm" variant="outline" className="mt-3" onClick={() => query.refetch()}>Спробувати ще</Button></div> : !contacts.length ? <p className="py-10 text-center text-sm text-copy-muted">Контактних осіб ще немає</p> : <div className="mt-4 divide-y divide-outline">{contacts.map((contact) => <article key={contact.id} className="py-4 first:pt-0 last:pb-0"><div className="flex flex-wrap items-start justify-between gap-3"><div className="flex flex-wrap items-center gap-2"><span className="text-sm text-copy-muted">{contact.position || "Посаду не вказано"}</span>{contact.is_primary && <span className="rounded-full bg-lime-soft px-2 py-0.5 text-xs font-semibold">Основний контакт</span>}</div>{canUpdate && <div className="flex gap-1"><Button size="icon" variant="ghost" aria-label={`Редагувати ${contact.full_name}`} onClick={() => setEditing(contact)}><Pencil className="size-4" /></Button><Button size="icon" variant="ghost" aria-label={`Видалити ${contact.full_name}`} onClick={() => setDeleting(contact)}><Trash2 className="size-4 text-danger" /></Button></div>}</div><dl className="mt-3 grid gap-3 rounded-xl bg-canvas-soft/60 p-4 sm:grid-cols-3"><ContactDetail label="ПІБ" value={contact.full_name} /><ContactDetail label="Email" value={contact.email} /><ContactDetail label="Телефон" value={contact.phone} /></dl>{contact.notes && <p className="mt-3 whitespace-pre-wrap text-sm text-copy-muted">{contact.notes}</p>}</article>)}</div>}
    <Modal open={editing !== null} title={editing?.id ? "Редагування контакту" : "Новий контакт"} onClose={() => setEditing(null)}><ClientContactForm contact={editing?.id ? editing : null} onSubmit={save} onCancel={() => setEditing(null)} isPending={mutations.create.isPending || mutations.update.isPending} /></Modal>
    <ConfirmDialog open={Boolean(deleting)} title="Видалити контактну особу?" description="Цю дію неможливо скасувати. Дані контактної особи буде видалено." confirmLabel="Видалити" danger isPending={mutations.remove.isPending} onConfirm={remove} onClose={() => setDeleting(null)} />
  </Card>;
}

function ContactDetail({ label, value }) {
  return <div className="min-w-0"><dt className="text-[11px] font-semibold uppercase tracking-wide text-copy-faint">{label}</dt><dd className="mt-1 break-words text-sm font-semibold text-ink">{value || "—"}</dd></div>;
}
