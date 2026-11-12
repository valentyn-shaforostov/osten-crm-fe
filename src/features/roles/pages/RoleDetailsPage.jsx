import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Modal } from "@/components/ui/modal";
import { Notice } from "@/components/ui/field";
import { RoleForm } from "@/features/roles/components/RoleForm";
import { RolePermissionsForm } from "@/features/roles/components/RolePermissionsForm";
import { usePermissions, useRole, useRoleMutations, useRolePermissions } from "@/features/roles/hooks/useRoles";
import { errorMessage } from "@/lib/api-data";
import { RoleDashboardWidgetsForm } from "@/features/dashboard/components/RoleDashboardWidgetsForm";
import { useDashboardCatalog, useDashboardMutations, useRoleDashboardWidgets } from "@/features/dashboard/hooks/useDashboard";

export function RoleDetailsPage() {
  const { roleId } = useParams(); const navigate = useNavigate(); const role = useRole(roleId); const available = usePermissions(); const assigned = useRolePermissions(roleId); const catalog = useDashboardCatalog(); const roleWidgets = useRoleDashboardWidgets(roleId); const dashboardMutations = useDashboardMutations(); const mutations = useRoleMutations();
  const [editing, setEditing] = useState(false); const [deleting, setDeleting] = useState(false); const [notice, setNotice] = useState(null);
  if (role.isPending || available.isPending || assigned.isPending || catalog.isPending || roleWidgets.isPending) return <p className="py-16 text-center text-copy-muted">Завантажуємо роль і дозволи…</p>;
  if (role.isError || available.isError || assigned.isError || catalog.isError || roleWidgets.isError) return <p className="py-16 text-center text-danger">{errorMessage(role.error || available.error || assigned.error || catalog.error || roleWidgets.error)}</p>;
  const owner = role.data.code === "owner";
  const updateName = async (data) => { try { await mutations.update.mutateAsync({ id: roleId, data }); setEditing(false); setNotice({ text: "Назву ролі оновлено." }); } catch (error) { setNotice({ kind: "error", text: errorMessage(error) }); throw error; } };
  const savePermissions = async (permissions) => { try { await mutations.permissions.mutateAsync({ id: roleId, permissions }); setNotice({ text: "Дозволи ролі оновлено." }); } catch (error) { setNotice({ kind: "error", text: errorMessage(error) }); } };
  const remove = async () => { try { await mutations.remove.mutateAsync(roleId); navigate("/settings/roles", { replace: true }); } catch (error) { setNotice({ kind: "error", text: error.status === 409 ? "Неможливо видалити роль, оскільки вона використовується співробітниками." : errorMessage(error) }); setDeleting(false); } };
  return <section className="space-y-5"><Link to="/settings/roles" className="inline-flex items-center gap-2 text-sm font-semibold text-copy-muted hover:text-ink"><ArrowLeft className="size-4" />До ролей</Link><header className="flex items-center justify-between gap-4"><h1 className="text-3xl font-extrabold">{role.data.name}</h1><div className="flex flex-wrap gap-2">{!owner && <Button variant="outline" onClick={() => setEditing(true)}><Pencil className="size-4" />Змінити назву</Button>}{!owner && <Button className="bg-danger hover:bg-danger/90" onClick={() => setDeleting(true)}><Trash2 className="size-4" />Видалити роль</Button>}</div></header><Notice kind={notice?.kind}>{notice?.text}</Notice><Card className="p-4 sm:p-5"><h2 className="mb-3 text-lg font-bold">Дозволи</h2><RolePermissionsForm available={available.data} selected={assigned.data} isPending={mutations.permissions.isPending} onSave={savePermissions} /></Card><RoleWidgetsEditor catalog={catalog.data} initial={roleWidgets.data} permissions={assigned.data} pending={dashboardMutations.roleWidgets.isPending} onSave={async widgets => { try { await dashboardMutations.roleWidgets.mutateAsync({ roleId, widgets }); setNotice({ text: "Віджети головної сторінки оновлено." }); } catch (error) { setNotice({ kind: "error", text: errorMessage(error) }); } }} /><Modal open={editing} title="Редагування ролі" onClose={() => setEditing(false)}><RoleForm defaultValue={role.data.name} label="Зберегти" onSubmit={updateName} onCancel={() => setEditing(false)} isPending={mutations.update.isPending} /></Modal><ConfirmDialog open={deleting} title="Видалити роль?" description={`Роль «${role.data.name}» буде видалено. Дію неможливо скасувати.`} confirmLabel="Видалити" danger isPending={mutations.remove.isPending} onConfirm={remove} onClose={() => setDeleting(false)} /></section>;
}

function RoleWidgetsEditor({ catalog, initial, permissions, pending, onSave }) { const [values, setValues] = useState(initial || []); return <Card className="p-4 sm:p-5"><h2 className="mb-3 text-lg font-bold">Головна сторінка</h2><RoleDashboardWidgetsForm catalog={catalog} selected={values} permissions={permissions} onChange={setValues} /><div className="mt-4 flex justify-end"><Button onClick={() => onSave(values)} disabled={pending}>{pending ? "Зберігаємо…" : "Зберегти віджети"}</Button></div></Card>; }
