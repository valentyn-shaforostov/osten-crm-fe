import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { groupPermissions, permissionCode } from "@/lib/permissions";

export function RolePermissionsForm({ available = [], selected = [], isPending, onSave, onCancel }) {
  const initial = useMemo(() => selected.map(permissionCode).filter(Boolean), [selected]);
  const [values, setValues] = useState(initial);
  const groups = Object.values(groupPermissions(available));
  const dirty = [...values].sort().join("|") !== [...initial].sort().join("|");
  const toggle = (code) => setValues((current) => current.includes(code) ? current.filter((item) => item !== code) : [...current, code]);
  return <div className="space-y-5">
    {groups.length === 0 ? <p className="text-sm text-copy-muted">Реєстр дозволів порожній.</p> : groups.map((group) => <fieldset key={group.key} className="rounded-xl border border-outline p-4"><legend className="px-2 font-bold">{group.label}</legend><div className="grid gap-3 sm:grid-cols-2">{group.permissions.map((permission) => <label key={permission.code} className="flex cursor-pointer items-start gap-3 rounded-lg p-2 hover:bg-canvas-soft"><input className="mt-1 size-4 accent-ink" type="checkbox" checked={values.includes(permission.code)} onChange={() => toggle(permission.code)} /><span><b className="block text-sm">{permission.label}</b><small className="text-copy-faint">{permission.code}</small></span></label>)}</div></fieldset>)}
    <div className="flex items-center justify-between gap-3"><span className="text-xs font-semibold text-copy-muted">{dirty ? "Є незбережені зміни" : "Зміни збережено"}</span><div className="flex gap-3"><Button variant="outline" onClick={() => { setValues(initial); onCancel?.(); }} disabled={isPending}>Скасувати</Button><Button onClick={() => onSave(values)} disabled={!dirty || isPending}>{isPending ? "Зберігаємо…" : "Зберегти зміни"}</Button></div></div>
  </div>;
}
