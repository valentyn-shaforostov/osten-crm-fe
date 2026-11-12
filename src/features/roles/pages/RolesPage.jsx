import { ChevronRight, Plus } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { Notice } from "@/components/ui/field";
import { RoleForm } from "@/features/roles/components/RoleForm";
import { usePermissions, useRoleMutations, useRoles } from "@/features/roles/hooks/useRoles";
import { errorMessage, formatDate } from "@/lib/api-data";
import { useDashboardCatalog } from "@/features/dashboard/hooks/useDashboard";

export function RolesPage() {
  const roles = useRoles(); const permissions = usePermissions(); const catalog = useDashboardCatalog(); const mutations = useRoleMutations();
  const [creating, setCreating] = useState(false); const [notice, setNotice] = useState(null);
  const create = async (data) => { try { await mutations.create.mutateAsync(data); setCreating(false); setNotice({ kind: "success", text: "Роль успішно створено." }); } catch (error) { setNotice({ kind: "error", text: errorMessage(error) }); throw error; } };
  return <section className="space-y-5"><header className="flex items-center justify-between gap-4"><div><h1 className="text-3xl font-extrabold">Ролі та права доступу</h1><p className="mt-1 text-sm text-copy-muted">Динамічні ролі та дозволи співробітників</p></div><Button onClick={() => setCreating(true)}><Plus className="size-4" />Створити роль</Button></header><Notice kind={notice?.kind}>{notice?.text}</Notice><Card>{roles.isPending ? <p className="p-14 text-center text-copy-muted">Завантажуємо ролі…</p> : roles.isError ? <p className="p-14 text-center text-danger">{errorMessage(roles.error)}</p> : !roles.data.length ? <p className="p-14 text-center text-copy-muted">Ролей ще немає</p> : <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm"><thead className="border-b border-outline bg-canvas-soft/60 text-xs text-copy-muted"><tr>{["Назва ролі", "Співробітники", "Дата створення", "Дії"].map((h) => <th key={h} className="px-5 py-3">{h}</th>)}</tr></thead><tbody>{roles.data.map((role) => <tr key={role.id} className="border-b border-outline last:border-0"><td className="px-5 py-4 font-bold">{role.name}{role.code === "owner" && <span className="ml-2 rounded-full bg-lime-soft px-2 py-1 text-[10px]">Повний доступ</span>}</td><td className="px-5 py-4">{role.users_count}</td><td className="px-5 py-4 text-copy-muted">{formatDate(role.created_at)}</td><td className="px-5 py-4"><Link to={`/settings/roles/${role.id}`} className="inline-flex items-center gap-1 font-semibold hover:underline">Керувати<ChevronRight className="size-4" /></Link></td></tr>)}</tbody></table></div>}</Card>
    <Modal open={creating} title="Створення ролі" onClose={() => setCreating(false)} className="max-w-3xl"><RoleForm availablePermissions={permissions.data || []} dashboardCatalog={catalog.data || []} onSubmit={create} onCancel={() => setCreating(false)} isPending={mutations.create.isPending} /></Modal>
  </section>;
}
