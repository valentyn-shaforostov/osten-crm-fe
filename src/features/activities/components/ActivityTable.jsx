import { TablePagination } from "@/components/ui/table-pagination";
import { DataTable } from "@/components/ui/data-table";
import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { BrandLoader } from "@/components/common/BrandLoader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ActivityEditDialog } from "@/features/activities/components/ActivityEditDialog";
import { ActivityDurationDisplay } from "@/features/tasks/components/ActivityDurationDisplay";
import { activityProject, activityTask } from "@/features/activities/utils/activity";
import { useActivityMutations } from "@/features/activities/hooks/useActivities";
import { errorMessage, formatDate } from "@/lib/api-data";

export function ActivityTable({ query, page, pageSize, onPage }) {
  const [editing, setEditing] = useState(null); const [deleting, setDeleting] = useState(null); const [actionError, setActionError] = useState(""); const mutations = useActivityMutations(editing || deleting);
  if (query.isPending) return <Card><BrandLoader label="Завантажуємо активності…" /></Card>;
  if (query.isError) return <Card className="p-10 text-center"><p className="text-danger">{errorMessage(query.error, "Не вдалося завантажити активності")}</p><Button className="mt-4" variant="outline" onClick={() => query.refetch()}>Повторити</Button></Card>;
  const entries = query.data?.items || [];
  const update = async (data) => { setActionError(""); try { await mutations.update.mutateAsync(data); setEditing(null); } catch (error) { setActionError(errorMessage(error, "Не вдалося оновити активність")); } };
  const remove = async () => { setActionError(""); try { await mutations.remove.mutateAsync(); setDeleting(null); if (entries.length === 1 && page > 1) onPage(page - 1); } catch (error) { setActionError(errorMessage(error, "Не вдалося видалити активність")); } };
  if (!entries.length) return <Card className="p-12 text-center text-sm text-copy-muted">За вибраний період активностей немає</Card>;
  return <><Card className="overflow-hidden"><div className="overflow-x-auto"><DataTable className="data-table w-full  text-left "><thead className="border-b border-outline bg-canvas-soft/60 text-xs text-copy-muted"><tr>{["Дата", "Проєкт", "Завдання", "Опис", "Тривалість", "Десяткові години", "Оплачуваний", "Дії"].map((label) => <th key={label} className="  font-semibold">{label}</th>)}</tr></thead><tbody>{entries.map((entry) => { const project = activityProject(entry); const task = activityTask(entry); return <tr key={entry.id} className="border-b border-outline last:border-0"><td className="whitespace-nowrap  ">{formatDate(entry.started_at || entry.activity_date)}</td><td className=" ">{project?.id ? <Link className="font-semibold hover:underline" to={`/projects/${project.id}`}>{project.name || project.project_number}</Link> : "Без проєкту"}</td><td className=" ">{task?.id ? <Link className="hover:underline" to={`/tasks/${task.id}`}>{task.title || task.name || task.task_number}</Link> : "Без завдання"}</td><td className="max-w-72  "><p className="line-clamp-3 whitespace-pre-wrap break-words">{entry.description || "—"}</p></td><td className=" "><ActivityDurationDisplay seconds={entry.duration_seconds || 0} mode="duration" /></td><td className="whitespace-nowrap  ">{entry.duration_seconds >= 0 ? <ActivityDurationDisplay seconds={entry.duration_seconds || 0} /> : "—"}</td><td className=" ">{entry.is_billable ? "Так" : "Ні"}</td><td className=" "><div className="flex gap-1"><button type="button" className="rounded-lg p-2 hover:bg-canvas-soft" aria-label="Редагувати активність" onClick={() => { setActionError(""); setEditing(entry); }}><Pencil className="size-4" /></button><button type="button" className="rounded-lg p-2 text-danger hover:bg-red-50" aria-label="Видалити активність" onClick={() => { setActionError(""); setDeleting(entry); }}><Trash2 className="size-4" /></button></div></td></tr>; })}</tbody></DataTable></div>{query.data.total > pageSize && <TablePagination page={page} pageSize={pageSize} total={query.data.total} pending={query.isFetching} onPage={onPage} />}</Card>{editing && <ActivityEditDialog activity={editing} pending={mutations.update.isPending} error={actionError} onClose={() => setEditing(null)} onSubmit={update} />}{deleting && <ConfirmDialog open title="Видалити активність?" description={actionError || "Запис часу буде видалено, а підсумки проєкту та завдання перераховано."} confirmLabel="Видалити" danger isPending={mutations.remove.isPending} onClose={() => setDeleting(null)} onConfirm={remove} />}{actionError && !editing && !deleting && <p className="mt-3 text-sm text-danger">{actionError}</p>}</>;
}
