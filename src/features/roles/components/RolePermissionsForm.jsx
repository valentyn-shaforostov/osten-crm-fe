import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { groupPermissions, permissionCode } from "@/lib/permissions";

export function RolePermissionsForm({ available = [], selected = [], isPending, onSave, onCancel }) {
  const initial = useMemo(() => selected.map(permissionCode).filter(Boolean), [selected]);
  const [values, setValues] = useState(initial);
  const groups = Object.values(groupPermissions(available));
  const dirty = [...values].sort().join("|") !== [...initial].sort().join("|");
  const toggle = (code) => setValues((current) => current.includes(code) ? current.filter((item) => item !== code) : [...current, code]);
  const toggleGroup = (permissions) => setValues((current) => {
    const codes = permissions.map((permission) => permission.code);
    const allSelected = codes.every((code) => current.includes(code));
    return allSelected ? current.filter((code) => !codes.includes(code)) : [...new Set([...current, ...codes])];
  });
  return <div className="space-y-3">
    {groups.length === 0 ? <p className="text-xs text-copy-muted">Реєстр дозволів порожній.</p> : groups.map((group) => {
      const selectedCount = group.permissions.filter((permission) => values.includes(permission.code)).length;
      const allSelected = selectedCount === group.permissions.length;
      return (
        <fieldset key={group.key} disabled={isPending} aria-label={group.label} className="min-w-0 overflow-hidden rounded-xl border border-outline bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-outline bg-canvas-soft px-4 py-3">
            <div className="flex items-center gap-2.5">
              <h3 className="text-sm font-bold text-ink">{group.label}</h3>
              <span className="rounded-md border border-outline bg-surface px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-copy-muted">{selectedCount} / {group.permissions.length}</span>
            </div>
            <label className="flex min-h-8 cursor-pointer items-center gap-2 rounded-lg border border-outline bg-surface px-2.5 text-xs font-semibold text-copy-muted transition-colors hover:border-lime-dark hover:text-ink">
              <input type="checkbox" className="size-3.5 shrink-0 accent-ink" aria-label={`Вибрати всі дозволи: ${group.label}`} checked={allSelected} ref={(input) => { if (input) input.indeterminate = selectedCount > 0 && !allSelected; }} onChange={() => toggleGroup(group.permissions)} />
              <span>Вибрати всі</span>
            </label>
          </div>
          <div className="grid gap-x-5 gap-y-1 p-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {group.permissions.map((permission) => (
              <label key={permission.code} className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg px-2 py-2 text-xs font-medium text-copy-muted hover:bg-canvas-soft hover:text-ink">
                <input className="size-3.5 shrink-0 accent-ink" type="checkbox" checked={values.includes(permission.code)} onChange={() => toggle(permission.code)} />
                <span>{permission.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      );
    })}
    <div className="flex flex-wrap items-center justify-between gap-3 pt-1"><span className="text-[11px] font-semibold text-copy-muted">{dirty ? "Є незбережені зміни" : "Зміни збережено"}</span><div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => { setValues(initial); onCancel?.(); }} disabled={isPending}>Скасувати</Button><Button size="sm" onClick={() => onSave(values)} disabled={!dirty || isPending}>{isPending ? "Зберігаємо…" : "Зберегти зміни"}</Button></div></div>
  </div>;
}
