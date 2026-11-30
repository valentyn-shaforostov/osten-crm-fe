import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Notice } from "@/components/ui/field";
import { useDashboardCatalog, useDashboardMutations, useDashboardPreferences } from "@/features/dashboard/hooks/useDashboard";
import { errorMessage } from "@/lib/api-data";

const groups = { workspace: "Робочий простір", team: "Команда", sales: "Продажі та маркетинг", marketing: "Продажі та маркетинг", finance: "Фінанси" };
export function DashboardSettingsDialog({ open, onClose, onSaved }) {
  const catalog = useDashboardCatalog(open); const preferences = useDashboardPreferences(open); const mutation = useDashboardMutations().preferences;
  const [hidden, setHidden] = useState([]); const [error, setError] = useState("");
  // Query data arrives after the dialog opens; keep unsaved edits local afterwards.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (preferences.data) setHidden(preferences.data.hidden_widgets || []); }, [preferences.data]);
  const grouped = useMemo(() => (catalog.data || []).reduce((acc, item) => { const key = item.group || item.group_code || "workspace"; (acc[key] ||= []).push(item); return acc; }, {}), [catalog.data]);
  const save = async (values = hidden) => { try { setError(""); await mutation.mutateAsync({ hidden_widgets: values }); onSaved?.(); onClose(); } catch (e) { setError(errorMessage(e)); } };
  return <Modal open={open} title="Налаштування головної сторінки" onClose={onClose} dismissible={!mutation.isPending}><form onSubmit={(event) => { event.preventDefault(); save(); }}><p className="mb-4 text-sm text-copy-muted">Оберіть віджети, які хочете бачити на головній сторінці</p>{error && <Notice kind="error">{error}</Notice>}<div className="space-y-4 pr-1">{Object.entries(grouped).map(([key, widgets]) => <fieldset key={key} className="rounded-xl border border-outline p-3"><legend className="px-1 text-sm font-bold">{groups[key] || widgets[0]?.group_name || key}</legend>{widgets.map(widget => { const code = widget.code || widget.widget_code; return <label key={code} className="flex cursor-pointer gap-3 border-b border-outline py-3 last:border-0"><input className="mt-1 size-4 accent-ink" type="checkbox" checked={!hidden.includes(code)} onChange={() => setHidden(items => items.includes(code) ? items.filter(x => x !== code) : [...items, code])} /><span><b className="block text-sm">{widget.title || widget.name}</b>{widget.description && <span className="text-xs text-copy-muted">{widget.description}</span>}</span></label>; })}</fieldset>)}</div><div className="mt-5 flex flex-wrap justify-end gap-2"><Button variant="outline" onClick={() => save([])} disabled={mutation.isPending}>Показати всі доступні віджети</Button><Button type="submit" disabled={mutation.isPending}>{mutation.isPending ? "Зберігаємо…" : "Зберегти"}</Button></div></form></Modal>;
}
