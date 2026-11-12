import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { groupPermissions } from "@/lib/permissions";
import { RoleDashboardWidgetsForm } from "@/features/dashboard/components/RoleDashboardWidgetsForm";

const schema = z.object({ name: z.string().trim().min(2, "Вкажіть назву ролі").max(100) });
export function RoleForm({ defaultValue = "", availablePermissions, dashboardCatalog = [], isPending, onSubmit, onCancel, label = "Створити роль" }) {
  const [permissions, setPermissions] = useState([]);
  const [dashboardWidgets, setDashboardWidgets] = useState([]);
  const { register, handleSubmit, setError, formState: { errors } } = useForm({ resolver: zodResolver(schema), defaultValues: { name: defaultValue } });
  const submit = async (data) => { try { await onSubmit(availablePermissions ? { ...data, permissions, dashboard_widgets: dashboardWidgets } : data); } catch (error) { if (error.fieldErrors?.name) setError("name", { message: error.fieldErrors.name }); } };
  const groups = Object.values(groupPermissions(availablePermissions || []));
  return <form className="space-y-5" onSubmit={handleSubmit(submit)}><Field label="Назва ролі" error={errors.name?.message}><Input autoFocus {...register("name")} /></Field>{availablePermissions && <><div className="space-y-3"><h3 className="text-sm font-semibold">Права доступу</h3>{groups.map((group) => <fieldset key={group.key} className="rounded-xl border border-outline p-3"><legend className="px-1 text-sm font-bold">{group.label}</legend>{group.permissions.map((permission) => <label key={permission.code} className="flex items-center gap-2 py-1.5 text-sm"><input type="checkbox" className="size-4 accent-ink" checked={permissions.includes(permission.code)} onChange={() => setPermissions((items) => items.includes(permission.code) ? items.filter((code) => code !== permission.code) : [...items, permission.code])} />{permission.label}</label>)}</fieldset>)}</div><div className="space-y-3"><h3 className="text-sm font-semibold">Головна сторінка</h3><RoleDashboardWidgetsForm catalog={dashboardCatalog} selected={dashboardWidgets} permissions={permissions} onChange={setDashboardWidgets} /></div></>}<div className="flex justify-end gap-3"><Button variant="outline" onClick={onCancel}>Скасувати</Button><Button type="submit" disabled={isPending}>{isPending ? "Зберігаємо…" : label}</Button></div></form>;
}
