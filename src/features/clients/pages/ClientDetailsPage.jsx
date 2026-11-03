import { Archive, ArrowLeft, Pencil, RotateCcw } from "lucide-react";
import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { Notice } from "@/components/ui/field";
import { BrandLoader } from "@/components/common/BrandLoader";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { ClientArchiveDialog } from "@/features/clients/components/ClientArchiveDialog";
import { ClientContacts } from "@/features/clients/components/ClientContacts";
import { ClientForm } from "@/features/clients/components/ClientForm";
import { ClientNotes } from "@/features/clients/components/ClientNotes";
import { Status } from "@/features/clients/components/ClientsTable";
import { userDisplayName } from "@/features/clients/utils/clientDisplay";
import { CLIENT_TYPES, clientTaxCodeLabel } from "@/features/clients/constants/clientTypes";
import { useClient, useClientMutations } from "@/features/clients/hooks/useClients";
import { useUsers } from "@/features/users/hooks/useUsers";
import { errorMessage, formatDate } from "@/lib/api-data";
import { cn } from "@/lib/utils";

export function ClientDetailsPage() {
  const { clientId } = useParams(); const [searchParams, setSearchParams] = useSearchParams(); const { hasPermission } = useAuth(); const query = useClient(clientId); const mutations = useClientMutations();
  const users = useUsers({ is_active: true, page: 1, page_size: 100, sort: "last_name", order: "asc" }); const [editing, setEditing] = useState(false); const [confirming, setConfirming] = useState(false); const [notice, setNotice] = useState(null);
  if (query.isPending) return <BrandLoader label="Завантажуємо картку клієнта…" className="min-h-[55vh]" />;
  if (query.isError) return <div className="py-16 text-center"><p className="text-danger">{errorMessage(query.error, "Не вдалося завантажити клієнта")}</p><Link className="mt-4 inline-block underline" to="/clients">До списку клієнтів</Link></div>;
  const client = query.data; const archived = client.is_archived || Boolean(client.archived_at); const canUpdate = hasPermission("clients.update") && !archived; const canArchive = hasPermission("clients.archive") && !archived; const canRestore = hasPermission("clients.restore") && archived;
  const activeTab = searchParams.get("tab") === "contacts" ? "contacts" : "main";
  const selectTab = (tab) => setSearchParams((current) => { const next = new URLSearchParams(current); if (tab === "main") next.delete("tab"); else next.set("tab", tab); return next; }, { replace: true });
  const update = async (data) => { const current = { client_type: client.client_type || null, name: client.name || null, tax_code: client.tax_code || null, signatory: client.signatory || null, signatory_position: client.signatory_position || null, signatory_authority: client.signatory_authority || null, email: client.email || null, phone: client.phone || null, responsible_user_id: client.responsible_user_id || client.responsible_user?.id || null, notes: client.notes || null }; const changes = Object.fromEntries(Object.entries(data).filter(([key, value]) => value !== current[key])); try { await mutations.update.mutateAsync({ id: client.id, data: changes }); setEditing(false); setNotice({ text: "Дані клієнта оновлено." }); } catch (error) { setNotice({ text: errorMessage(error, "Не вдалося оновити клієнта"), kind: "error" }); throw error; } };
  const archiveOrRestore = async () => { try { if (archived) await mutations.restore.mutateAsync(client.id); else await mutations.archive.mutateAsync(client.id); setConfirming(false); setNotice({ text: archived ? "Клієнта відновлено." : "Клієнта архівовано." }); } catch (error) { setConfirming(false); setNotice({ text: errorMessage(error), kind: "error" }); } };
  return <section className="space-y-5">
    <Link to="/clients" className="inline-flex items-center gap-2 text-sm font-semibold text-copy-muted hover:text-ink"><ArrowLeft className="size-4" />До клієнтів</Link>
    <header className="flex flex-wrap items-start justify-between gap-4"><div className="space-y-2"><div className="flex flex-wrap items-center gap-3"><h1 className="text-3xl font-extrabold">{client.name}</h1><Status archived={archived} /></div><p className="text-sm text-copy-muted">{CLIENT_TYPES[client.client_type] || client.client_type}</p></div><div className="flex flex-wrap gap-2">{canUpdate && <Button variant="outline" onClick={() => setEditing(true)}><Pencil className="size-4" />Редагувати</Button>}{canArchive && <Button className="bg-danger hover:bg-danger/90" onClick={() => setConfirming(true)}><Archive className="size-4" />Архівувати</Button>}{canRestore && <Button onClick={() => setConfirming(true)}><RotateCcw className="size-4" />Відновити клієнта</Button>}</div></header>
    <Notice kind={notice?.kind}>{notice?.text}</Notice>
    <nav className="flex gap-1 overflow-x-auto border-b border-outline" aria-label="Розділи картки клієнта" role="tablist">
      <ClientTab active={activeTab === "main"} onClick={() => selectTab("main")}>Головна</ClientTab>
      <ClientTab active={activeTab === "contacts"} onClick={() => selectTab("contacts")}>Контактні особи</ClientTab>
    </nav>
    {activeTab === "main" ? <div className="space-y-5" role="tabpanel">
      <Card><dl className="grid gap-px overflow-hidden rounded-[18px] bg-outline sm:grid-cols-2 lg:grid-cols-3"><Detail label="ПІБ / Найменування" value={client.name} /><Detail label={clientTaxCodeLabel(client.client_type)} value={client.tax_code} /><Detail label="Тип клієнта" value={CLIENT_TYPES[client.client_type] || client.client_type} /><Detail label="Відповідальний" value={client.responsible_user ? `${userDisplayName(client.responsible_user)}${client.responsible_user.is_active === false ? " (неактивний)" : ""}` : client.responsible_user_name} /><Detail label="Email" value={client.email} /><Detail label="Телефон" value={client.phone} /><Detail label="Дата створення" value={formatDate(client.created_at)} /><Detail label="Остання зміна" value={formatDate(client.updated_at)} /></dl></Card>
      <Card className="p-5"><h2 className="text-lg font-bold">Підписант</h2><dl className="mt-4 grid gap-4 sm:grid-cols-2"><SignerDetail label="ПІБ підписанта" value={client.signatory} /><SignerDetail label="Посада підписанта" value={client.signatory_position} /><SignerDetail className="sm:col-span-2" label="Підстава повноважень" value={client.signatory_authority} /></dl></Card>
      <ClientNotes client={client} canUpdate={canUpdate} updateMutation={mutations.update} />
    </div> : <div role="tabpanel"><ClientContacts clientId={client.id} canUpdate={canUpdate} /></div>}
    <Modal open={editing} title="Редагування клієнта" onClose={() => setEditing(false)} className="max-w-3xl"><ClientForm client={client} users={users.data?.items || []} onSubmit={update} onCancel={() => setEditing(false)} isPending={mutations.update.isPending} /></Modal>
    <ClientArchiveDialog client={client} open={confirming} isPending={mutations.archive.isPending || mutations.restore.isPending} onConfirm={archiveOrRestore} onClose={() => setConfirming(false)} />
  </section>;
}

function Detail({ label, value }) { return <div className="bg-surface p-5"><dt className="text-xs font-semibold uppercase text-copy-faint">{label}</dt><dd className="mt-2 font-semibold">{value || "—"}</dd></div>; }
function SignerDetail({ label, value, className = "" }) { return <div className={className}><dt className="text-xs font-semibold uppercase text-copy-faint">{label}</dt><dd className="mt-2 whitespace-pre-wrap font-semibold">{value || "Не вказано"}</dd></div>; }

function ClientTab({ active, children, onClick }) {
  return <button type="button" role="tab" aria-selected={active} onClick={onClick} className={cn("relative shrink-0 px-4 py-3 text-sm font-semibold transition-colors", active ? "text-ink after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-ink" : "text-copy-muted hover:text-ink")}>{children}</button>;
}
