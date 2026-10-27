import { Plus, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Notice, Select } from "@/components/ui/field";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useRoles } from "@/features/roles/hooks/useRoles";
import { UserForm } from "@/features/users/components/UserForm";
import { UsersTable } from "@/features/users/components/UsersTable";
import { useUserMutations, useUsers } from "@/features/users/hooks/useUsers";
import { errorMessage } from "@/lib/api-data";

export function UsersPage() {
  const { hasPermission, isOwner } = useAuth();
  const canManage = hasPermission("users.manage");
  const [filters, setFilters] = useState({ search: "", role_id: "", is_active: "", page: 1, page_size: 20, sort: "created_at", order: "desc" });
  const [draft, setDraft] = useState(filters.search);
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState(null);
  const users = useUsers(filters); const roles = useRoles(); const mutations = useUserMutations();
  const updateFilter = (key, value) => setFilters((current) => ({ ...current, [key]: value, page: 1 }));
  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setFilters((current) => current.search === draft ? current : { ...current, search: draft, page: 1 });
    }, 350);
    return () => window.clearTimeout(timeoutId);
  }, [draft]);
  const create = async (data) => { try { const created = await mutations.create.mutateAsync(data); setCreating(false); setNotice({ text: created?.invitation_status ? `Співробітника створено. Статус запрошення: ${created.invitation_status}` : "Співробітника створено.", kind: "success" }); } catch (error) { setNotice({ text: errorMessage(error, "Не вдалося створити співробітника"), kind: "error" }); throw error; } };
  const totalPages = Math.max(1, Math.ceil((users.data?.total || 0) / filters.page_size));
  return <section className="space-y-5"><header className="flex flex-wrap items-center justify-between gap-4"><div><h1 className="text-3xl font-extrabold">Співробітники</h1><p className="mt-1 text-sm text-copy-muted">Користувачі CRM та їхні ролі</p></div>{canManage && <Button onClick={() => setCreating(true)}><Plus className="size-4" />Додати співробітника</Button>}</header><Notice kind={notice?.kind}>{notice?.text}</Notice>
    <Card><div className="grid gap-3 border-b border-outline p-4 md:grid-cols-[1fr_220px_180px_190px]"><div className="relative"><Search className="absolute left-3 top-3.5 size-4 text-copy-faint" /><Input className="h-11 pl-10" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Пошук за ПІБ або email" /></div><Select className="h-11" aria-label="Фільтр за роллю" value={filters.role_id} onChange={(e) => updateFilter("role_id", e.target.value)}><option value="">Усі ролі</option>{(roles.data || []).map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}</Select><Select className="h-11" aria-label="Фільтр за статусом" value={filters.is_active} onChange={(e) => updateFilter("is_active", e.target.value)}><option value="">Усі статуси</option><option value="true">Активні</option><option value="false">Неактивні</option></Select><Select className="h-11" aria-label="Сортування" value={`${filters.sort}:${filters.order}`} onChange={(e) => { const [sort, order] = e.target.value.split(":"); setFilters((f) => ({ ...f, sort, order, page: 1 })); }}><option value="created_at:desc">Спочатку нові</option><option value="created_at:asc">Спочатку старі</option><option value="last_name:asc">За прізвищем</option></Select></div>
      {users.isPending ? <div className="p-14 text-center text-copy-muted">Завантажуємо співробітників…</div> : users.isError ? <div className="p-14 text-center"><p className="text-danger">{errorMessage(users.error, "Не вдалося завантажити співробітників")}</p><Button className="mt-4" variant="outline" onClick={() => users.refetch()}>Спробувати ще</Button></div> : <UsersTable users={users.data.items} canManage={canManage} />}
      {!users.isPending && !users.isError && users.data.total > filters.page_size && <div className="flex items-center justify-between border-t border-outline p-4 text-sm"><span>Сторінка {filters.page} з {totalPages}</span><div className="flex gap-2"><Button size="sm" variant="outline" disabled={filters.page <= 1} onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}>Назад</Button><Button size="sm" variant="outline" disabled={filters.page >= totalPages} onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}>Далі</Button></div></div>}
    </Card><Modal open={creating} title="Новий співробітник" onClose={() => setCreating(false)}><UserForm roles={roles.data} canAssignOwner={isOwner} onSubmit={create} onCancel={() => setCreating(false)} isPending={mutations.create.isPending} submitLabel="Створити" /></Modal></section>;
}
