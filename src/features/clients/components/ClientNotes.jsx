import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/field";
import { errorMessage } from "@/lib/api-data";

export function ClientNotes({ client, canUpdate, updateMutation }) {
  const [editing, setEditing] = useState(false); const [value, setValue] = useState(client.notes || ""); const [notice, setNotice] = useState(null);
  const save = async () => { try { await updateMutation.mutateAsync({ id: client.id, data: { notes: value.trim() || null } }); setEditing(false); setNotice({ text: "Нотатку оновлено." }); } catch (error) { setNotice({ text: errorMessage(error, "Не вдалося оновити нотатку"), kind: "error" }); } };
  return <Card className="p-5 sm:p-6"><div className="flex items-center justify-between"><h2 className="text-xl font-bold">Нотатки</h2>{canUpdate && !editing && <Button size="sm" variant="outline" onClick={() => setEditing(true)}>Редагувати</Button>}</div><div className="mt-4"><Notice kind={notice?.kind}>{notice?.text}</Notice></div>{editing ? <div className="mt-4"><textarea aria-label="Нотатки" className="min-h-40 w-full rounded-xl border border-outline bg-surface px-4 py-3 text-sm outline-none focus:border-ink" value={value} onChange={(event) => setValue(event.target.value)} /><div className="mt-3 flex justify-end gap-2"><Button variant="outline" onClick={() => { setEditing(false); setValue(client.notes || ""); }}>Скасувати</Button><Button onClick={save} disabled={updateMutation.isPending}>{updateMutation.isPending ? "Зберігаємо…" : "Зберегти"}</Button></div></div> : <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-copy-muted">{client.notes || "Нотаток ще немає"}</p>}</Card>;
}
