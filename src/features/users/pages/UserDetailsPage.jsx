import { ArrowLeft, Mail, Pencil, Power } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Modal } from "@/components/ui/modal";
import { Notice } from "@/components/ui/field";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useRoles } from "@/features/roles/hooks/useRoles";
import { UserForm } from "@/features/users/components/UserForm";
import { useUser, useUserMutations } from "@/features/users/hooks/useUsers";
import { errorMessage, formatDate } from "@/lib/api-data";

export function UserDetailsPage() {
  const { userId } = useParams(); const { hasPermission, isOwner } = useAuth(); const canManage = hasPermission("users.manage");
  const query = useUser(userId); const roles = useRoles(); const mutations = useUserMutations();
  const [edit, setEdit] = useState(false); const [action, setAction] = useState(null); const [notice, setNotice] = useState(null);
  if (query.isPending) return <p className="py-16 text-center text-copy-muted">Завантажуємо профіль…</p>;
  if (query.isError) return <div className="py-16 text-center"><p className="text-danger">{errorMessage(query.error)}</p><Link className="mt-4 inline-block underline" to="/users">До списку</Link></div>;
  const user = query.data;
  const canEditProtectedUser = canManage && (user.role?.code !== "owner" || isOwner);
  const update = async (data) => { const current = { first_name: user.first_name || "", last_name: user.last_name || "", email: user.email || "", role_id: user.role?.id || user.role_id || "", daily_work_target_minutes: user.daily_work_target_minutes ?? null }; const changes = Object.fromEntries(Object.entries(data).filter(([key, value]) => value !== current[key])); try { await mutations.update.mutateAsync({ id: user.id, data: changes }); setEdit(false); setNotice({ text: "Дані співробітника оновлено." }); } catch (error) { setNotice({ text: errorMessage(error), kind: "error" }); throw error; } };
  const confirm = async () => { try { if (action === "status") { await mutations.status.mutateAsync({ id: user.id, isActive: !user.is_active }); setNotice({ text: user.is_active ? "Співробітника деактивовано." : "Співробітника активовано." }); } else { await mutations.resend.mutateAsync(user.id); setNotice({ text: "Запит на повторне запрошення виконано." }); } setAction(null); } catch (error) { setNotice({ text: errorMessage(error), kind: "error" }); setAction(null); } };
  return <section className="space-y-5"><Link to="/users" className="inline-flex items-center gap-2 text-sm font-semibold text-copy-muted hover:text-ink"><ArrowLeft className="size-4" />До співробітників</Link><header className="flex flex-wrap items-start justify-between gap-4"><div><h1 className="page-title  ">{[user.first_name, user.last_name].filter(Boolean).join(" ")}</h1><p className="mt-1 text-copy-muted">{user.email}</p></div>{canEditProtectedUser && <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => setEdit(true)}><Pencil className="size-4" />Редагувати</Button><Button variant="outline" onClick={() => setAction("invite")}><Mail className="size-4" />Надіслати запрошення</Button><Button onClick={() => setAction("status")} className={user.is_active ? "bg-danger hover:bg-danger/90" : ""}><Power className="size-4" />{user.is_active ? "Деактивувати" : "Активувати"}</Button></div>}</header>{canManage && !canEditProtectedUser && <Notice>Зміни облікового запису owner доступні лише власнику. Остаточні обмеження перевіряє backend.</Notice>}<Notice kind={notice?.kind}>{notice?.text}</Notice><Card className="grid gap-px overflow-hidden bg-outline sm:grid-cols-2"><Detail label="Ім’я та по батькові" value={user.first_name} /><Detail label="Прізвище" value={user.last_name} /><Detail label="Email" value={user.email} /><Detail label="Роль" value={user.role?.name} /><Detail label="Статус" value={user.is_active ? "Активний" : "Неактивний"} /><Detail label="Дата створення" value={formatDate(user.created_at)} /></Card>
    <Card><Detail label="Денна ціль робочого часу" value={user.daily_work_target_minutes == null ? "Не встановлено" : `${Math.floor(user.daily_work_target_minutes / 60)} год ${user.daily_work_target_minutes % 60} хв`} /></Card>
    {hasPermission("reports.employees.view") && <Link
      className="inline-flex min-h-11 items-center rounded-xl border border-outline bg-surface px-4 text-sm font-semibold"
      to={`/reports/employees/${encodeURIComponent(user.id)}`}>Звіт про робочий час</Link>}
    <Modal open={edit} title="Редагування співробітника" onClose={() => setEdit(false)}><UserForm user={user} roles={roles.data} canAssignOwner={isOwner} onSubmit={update} onCancel={() => setEdit(false)} isPending={mutations.update.isPending} /></Modal>
    <ConfirmDialog open={Boolean(action)} title={action === "invite" ? "Повторно надіслати запрошення?" : user.is_active ? "Деактивувати співробітника?" : "Активувати співробітника?"} description={action === "invite" ? "Backend перевірить, чи можна повторно надіслати запрошення." : user.is_active ? "Після деактивації співробітник втратить доступ до CRM, а його активні сеанси будуть завершені." : "Співробітник знову отримає доступ до CRM."} confirmLabel={action === "invite" ? "Надіслати" : user.is_active ? "Деактивувати" : "Активувати"} danger={action === "status" && user.is_active} isPending={mutations.status.isPending || mutations.resend.isPending} onConfirm={confirm} onClose={() => setAction(null)} />
  </section>;
}
function Detail({ label, value }) { return <div className="bg-surface p-5"><dt className="text-xs font-semibold uppercase text-copy-faint">{label}</dt><dd className="mt-2 font-semibold">{value || "—"}</dd></div>; }
