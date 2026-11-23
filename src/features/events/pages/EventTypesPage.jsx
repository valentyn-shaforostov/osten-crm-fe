import { DataTable } from "@/components/ui/data-table";
import { Pencil, Plus, Power, Trash2 } from "lucide-react";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { BrandLoader } from "@/components/common/BrandLoader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Field, Notice } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { createEventType, deleteEventType, updateEventType } from "@/features/events/api/eventTypes.api";
import { eventKeys, useEventTypes } from "@/features/events/hooks/useEvents";
import { SettingsHeader } from "@/features/settings/components/SettingsNavigation";
import { errorMessage } from "@/lib/api-data";

export function EventTypesPage() {
  const query = useEventTypes({});
  const client = useQueryClient();
  const [editing, setEditing] = useState(null);
  const [toggling, setToggling] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [notice, setNotice] = useState(null);
  const refresh = () => client.invalidateQueries({ queryKey: eventKeys.typesRoot });
  const saveMutation = useMutation({ mutationFn: ({ id, data }) => id ? updateEventType(id, data) : createEventType(data) });
  const deleteMutation = useMutation({ mutationFn: deleteEventType });
  const save = async (data) => { try { await saveMutation.mutateAsync({ id: editing?.id, data }); await refresh(); setNotice({ text: editing?.id ? "Тип події оновлено." : "Тип події створено." }); setEditing(null); } catch (error) { setNotice({ kind: "error", text: errorMessage(error) }); } };
  const toggle = async () => { try { await saveMutation.mutateAsync({ id: toggling.id, data: { is_active: toggling.is_active === false } }); await refresh(); setToggling(null); } catch (error) { setNotice({ kind: "error", text: errorMessage(error) }); setToggling(null); } };
  const remove = async () => { try { await deleteMutation.mutateAsync(deleting.id); await refresh(); setDeleting(null); setNotice({ text: "Тип події видалено." }); } catch (error) { setNotice({ kind: "error", text: errorMessage(error) }); setDeleting(null); } };

  return <section className="mx-auto max-w-6xl space-y-5"><SettingsHeader /><nav className="flex gap-1 rounded-xl bg-canvas-soft p-1" aria-label="Налаштування подій"><span className="rounded-lg bg-surface px-4 py-2 text-sm font-semibold text-ink shadow-sm">Типи</span></nav><div className="flex items-center justify-between gap-4"><div><h2 className="section-title  ">Типи подій</h2><p className="text-sm text-copy-muted">Керування довідником типів подій</p></div><Button onClick={() => setEditing({})}><Plus className="size-4" />Додати тип</Button></div><Notice kind={notice?.kind}>{notice?.text}</Notice><Card className="overflow-hidden">{query.isPending ? <BrandLoader label="Завантажуємо типи подій…" /> : query.isError ? <p className="p-10 text-center text-danger">{errorMessage(query.error)}</p> : !query.data?.items?.length ? <p className="p-10 text-center text-sm text-copy-muted">Типів подій ще немає</p> : <div className="overflow-x-auto"><DataTable className="data-table w-full  text-left "><thead className="bg-canvas-soft text-xs text-copy-muted"><tr>{["Назва", "Порядок", "Активність", "Дії"].map((label) => <th key={label} className=" ">{label}</th>)}</tr></thead><tbody>{query.data.items.map((item) => <tr key={item.id} className="border-t border-outline"><td className="  font-semibold">{item.name}</td><td className=" ">{item.sort_order ?? 0}</td><td className=" "><span className={`rounded-full px-2 py-1 text-xs font-semibold ${item.is_active === false ? "bg-slate-200 text-copy-muted" : "bg-lime-soft"}`}>{item.is_active === false ? "Неактивний" : "Активний"}</span></td><td className=" "><div className="flex gap-1"><Action label={`Редагувати ${item.name}`} onClick={() => setEditing(item)}><Pencil /></Action><Action label={item.is_active === false ? `Активувати ${item.name}` : `Деактивувати ${item.name}`} onClick={() => setToggling(item)}><Power /></Action><Action label={`Видалити ${item.name}`} danger onClick={() => setDeleting(item)}><Trash2 /></Action></div></td></tr>)}</tbody></DataTable></div>}</Card><Modal open={editing !== null} title={editing?.id ? "Редагувати тип" : "Додати тип"} onClose={() => setEditing(null)}><TypeForm item={editing?.id ? editing : null} pending={saveMutation.isPending} onCancel={() => setEditing(null)} onSubmit={save} /></Modal><ConfirmDialog open={Boolean(toggling)} title={toggling?.is_active === false ? "Активувати тип події?" : "Деактивувати тип події?"} description={toggling?.is_active === false ? "Тип знову буде доступний для нових подій." : "Тип більше не буде доступний для нових подій. Існуючі події збережуть цей тип."} confirmLabel={toggling?.is_active === false ? "Активувати" : "Деактивувати"} danger={toggling?.is_active !== false} isPending={saveMutation.isPending} onConfirm={toggle} onClose={() => setToggling(null)} /><ConfirmDialog open={Boolean(deleting)} title="Видалити тип події?" description="Тип можна видалити, якщо він не використовується в подіях. Цю дію неможливо скасувати." confirmLabel="Видалити" danger isPending={deleteMutation.isPending} onConfirm={remove} onClose={() => setDeleting(null)} /></section>;
}

function Action({ label, danger, onClick, children }) { return <Button size="icon" variant="ghost" className={danger ? "text-danger hover:bg-red-50 hover:text-danger" : undefined} title={label} aria-label={label} onClick={onClick}>{children}</Button>; }

function TypeForm({ item, pending, onCancel, onSubmit }) {
  const [form, setForm] = useState({ name: item?.name || "", sort_order: item?.sort_order ?? 0, is_active: item?.is_active !== false });
  const submit = (event) => { event.preventDefault(); onSubmit({ name: form.name.trim(), sort_order: Number(form.sort_order), is_active: form.is_active }); };
  return <form className="space-y-4" onSubmit={submit}><Field label="Назва"><Input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field><Field label="Порядок"><Input min="0" type="number" value={form.sort_order} onChange={(event) => setForm({ ...form, sort_order: event.target.value })} /></Field><label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={form.is_active} onChange={(event) => setForm({ ...form, is_active: event.target.checked })} />Активний</label><div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onCancel}>Скасувати</Button><Button type="submit" disabled={pending || !form.name.trim()}>{pending ? "Зберігаємо…" : "Зберегти"}</Button></div></form>;
}
