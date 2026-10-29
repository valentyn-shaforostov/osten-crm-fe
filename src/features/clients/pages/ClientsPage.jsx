import { Plus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { Notice } from "@/components/ui/field";
import { BrandLoader } from "@/components/common/BrandLoader";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { ClientFilters } from "@/features/clients/components/ClientFilters";
import { ClientForm } from "@/features/clients/components/ClientForm";
import { ClientsTable } from "@/features/clients/components/ClientsTable";
import { useClientMutations, useClients } from "@/features/clients/hooks/useClients";
import { useUsers } from "@/features/users/hooks/useUsers";
import { errorMessage } from "@/lib/api-data";

const defaults = { search: "", client_type: "", responsible_user_id: "", is_archived: "false", sort: "created_at", order: "desc", page: 1, page_size: 20 };

export function ClientsPage() {
  const { hasPermission } = useAuth(); const canCreate = hasPermission("clients.create"); const navigate = useNavigate(); const [params, setParams] = useSearchParams();
  const filters = useMemo(() => ({ ...defaults, search: params.get("search") || "", client_type: params.get("client_type") || "", responsible_user_id: params.get("responsible_user_id") || "", is_archived: params.has("is_archived") ? params.get("is_archived") : "false", sort: params.get("sort") || "created_at", order: params.get("order") || "desc", page: Math.max(1, Number(params.get("page")) || 1) }), [params]);
  const [draftSearch, setDraftSearch] = useState(filters.search); const [creating, setCreating] = useState(false); const [notice, setNotice] = useState(null);
  const query = useClients(filters); const users = useUsers({ is_active: true, page: 1, page_size: 100, sort: "last_name", order: "asc" }); const mutations = useClientMutations();
  const patchParams = (changes) => setParams((current) => { const next = new URLSearchParams(current); Object.entries(changes).forEach(([key, value]) => { if (value === "" || value == null || (key === "page" && Number(value) === 1)) next.delete(key); else next.set(key, String(value)); }); return next; }, { replace: true });
  useEffect(() => { const timeout = window.setTimeout(() => { if (draftSearch !== filters.search) patchParams({ search: draftSearch, page: 1 }); }, 350); return () => window.clearTimeout(timeout); }, [draftSearch, filters.search]); // eslint-disable-line react-hooks/exhaustive-deps
  const change = (key, value) => { if (key === "sorting") { const [sort, order] = value.split(":"); patchParams({ sort, order, page: 1 }); } else patchParams({ [key]: value, page: 1 }); };
  const create = async (data) => { try { const created = await mutations.create.mutateAsync(data); setCreating(false); setNotice({ text: "Клієнта створено." }); if (created?.id) navigate(`/clients/${created.id}`); } catch (error) { setNotice({ text: errorMessage(error, "Не вдалося створити клієнта"), kind: "error" }); throw error; } };
  const totalPages = Math.max(1, Math.ceil((query.data?.total || 0) / filters.page_size));
  return <section className="space-y-5"><header className="flex flex-wrap items-center justify-between gap-4"><div><h1 className="text-3xl font-extrabold">Клієнти</h1><p className="mt-1 text-sm text-copy-muted">Клієнтська база та відповідальні співробітники</p></div>{canCreate && <Button onClick={() => setCreating(true)}><Plus className="size-4" />Додати клієнта</Button>}</header><Notice kind={notice?.kind}>{notice?.text}</Notice><Card><ClientFilters filters={filters} search={draftSearch} users={users.data?.items || []} onSearch={setDraftSearch} onChange={change} />{query.isPending ? <BrandLoader label="Завантажуємо клієнтів…" /> : query.isError ? <div className="p-14 text-center"><p className="text-danger">{errorMessage(query.error, "Не вдалося завантажити клієнтів")}</p><Button className="mt-4" variant="outline" onClick={() => query.refetch()}>Спробувати ще</Button></div> : <ClientsTable clients={query.data.items} />}{!query.isPending && !query.isError && query.data.total > filters.page_size && <div className="flex items-center justify-between border-t border-outline p-4 text-sm"><span>Сторінка {filters.page} з {totalPages}</span><div className="flex gap-2"><Button size="sm" variant="outline" disabled={filters.page <= 1} onClick={() => patchParams({ page: filters.page - 1 })}>Назад</Button><Button size="sm" variant="outline" disabled={filters.page >= totalPages} onClick={() => patchParams({ page: filters.page + 1 })}>Далі</Button></div></div>}</Card><Modal open={creating} title="Новий клієнт" onClose={() => setCreating(false)}><ClientForm users={users.data?.items || []} onSubmit={create} onCancel={() => setCreating(false)} isPending={mutations.create.isPending} submitLabel="Створити" /></Modal></section>;
}
