import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { groupPermissions, permissionCode } from "@/lib/permissions";

export function RolePermissionsForm({ available = [], selected = [], isPending, onSave, onCancel }) {
  const initial = useMemo(() => selected.map(permissionCode).filter(Boolean), [selected]);
  const [values, setValues] = useState(initial);
  const groups = Object.values(groupPermissions(available));
  const dirty = [...values].sort().join("|") !== [...initial].sort().join("|");
  const toggle = (code) => setValues((current) => current.includes(code) ? current.filter((item) => item !== code) : [...current, code]);
  return <div className="space-y-3">
    {groups.length === 0 ? <p className="text-xs text-copy-muted">Реєстр дозволів порожній.</p> : groups.map((group) => <fieldset key={group.key} className="rounded-lg border border-outline px-3 pb-2.5 pt-1"><legend className="px-1.5 text-sm font-bold">{group.label}</legend><div className="grid gap-x-3 gap-y-0.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{group.permissions.map((permission) => <label key={permission.code} className="flex min-h-8 cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 text-xs font-semibold hover:bg-canvas-soft"><input className="size-3.5 shrink-0 accent-ink" type="checkbox" checked={values.includes(permission.code)} onChange={() => toggle(permission.code)} /><span>{permission.label}</span></label>)}</div></fieldset>)}
    <div className="flex flex-wrap items-center justify-between gap-3 pt-1"><span className="text-[11px] font-semibold text-copy-muted">{dirty ? "Є незбережені зміни" : "Зміни збережено"}</span><div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => { setValues(initial); onCancel?.(); }} disabled={isPending}>Скасувати</Button><Button size="sm" onClick={() => onSave(values)} disabled={!dirty || isPending}>{isPending ? "Зберігаємо…" : "Зберегти зміни"}</Button></div></div>
  </div>;
}
