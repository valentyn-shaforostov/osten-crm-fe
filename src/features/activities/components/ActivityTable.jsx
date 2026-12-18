import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Pencil, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { BrandLoader } from "@/components/common/BrandLoader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DataTable } from "@/components/ui/data-table";
import { TablePagination } from "@/components/ui/table-pagination";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { errorMessage } from "@/lib/api-data";
import { getActivityTypes } from "../api/activities.api";
import { useActivityMutations } from "../hooks/useActivities";
import { activityBillingLabel, activityDuration, canChangeActivity } from "../utils/activity";
import { ActivityEditDialog } from "./ActivityEditDialog";

const columns = ["Дата", "Співробітник", "Проєкт", "Завдання", "Опис", "Вид діяльності", "Фактичний час", "Округлений час", "Оплачуваний", "Дії"];

export function ActivityTable({ query, page, pageSize, onPage, readOnly = false }) {
  const { user, hasPermission } = useAuth();
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [actionError, setActionError] = useState("");
  const entries = query.data?.items || [];
  const types = useQuery({ queryKey: ["activity-types"], queryFn: ({ signal }) => getActivityTypes(signal),
    enabled: entries.some(({ activity_type_id }) => activity_type_id), retry: false });
  const mutations = useActivityMutations(editing || deleting);
  if (query.isPending) return <Card><BrandLoader label="Завантажуємо активності…" /></Card>;
  if (query.isError) return <Card className="p-6 text-center">
    <p className="text-danger">{errorMessage(query.error, "Не вдалося завантажити активності")}</p>
    <Button className="mt-4" variant="outline" onClick={() => query.refetch()}>Повторити</Button>
  </Card>;
  async function update(data) {
    setActionError("");
    try {
      await mutations.update.mutateAsync(data);
      setEditing(null);
    } catch {
      setActionError("Не вдалося оновити активність. Перевірте поля та доступ до пов’язаних карток.");
    }
  }
  async function remove() {
    setActionError("");
    try {
      await mutations.remove.mutateAsync();
      setDeleting(null);
      if (entries.length === 1 && page > 1) onPage(page - 1);
    } catch {
      setActionError("Не вдалося видалити активність.");
    }
  }
  if (!entries.length) return <Card className="p-6 text-center text-sm text-copy-muted">За вибраний період активностей немає</Card>;
  return <>
    <Card className="min-w-0 overflow-hidden">
      <div className="max-w-full overflow-x-auto" tabIndex={0} role="region" aria-label="Список активностей">
        <DataTable className="data-table w-full text-left">
          <thead className="border-b border-outline bg-canvas-soft/60 text-xs text-copy-muted"><tr>
            {columns.map((label) => <th key={label} scope="col" className="font-semibold">{label}</th>)}
          </tr></thead>
          <tbody>{entries.map((entry) => <tr key={entry.id} className="border-b border-outline last:border-0">
            <td className="whitespace-nowrap"><Link className="font-semibold hover:underline" to={`/activities/${entry.id}`}>
              {entry.activity_date || "Деталі"}
            </Link></td>
            <td>{[entry.user?.last_name, entry.user?.first_name].filter(Boolean).join(" ") || "Не зазначено"}</td>
            <td>{entry.project?.id
              ? <Link className="font-semibold hover:underline" to={`/projects/${entry.project.id}`}>{entry.project.name || entry.project.project_number}</Link>
              : entry.project_id ? "Обмежений доступ" : "Без проєкту"}</td>
            <td>{entry.task?.id
              ? <Link className="hover:underline" to={`/tasks/${entry.task.id}`}>{entry.task.title || entry.task.task_number}</Link>
              : entry.task_id ? "Обмежений доступ" : "Без завдання"}</td>
            <td className="max-w-72">
              <p className="line-clamp-3 whitespace-pre-wrap [overflow-wrap:anywhere]">{entry.description ?? "Не зазначено"}</p>
              {entry.historical && <small className="font-semibold">Історична активність</small>}
            </td>
            <td>{types.data?.find(({ id }) => id === entry.activity_type_id)?.name ?? "—"}</td>
            <td>{activityDuration(entry.duration_seconds)}</td>
            <td>{activityDuration(entry.rounded_seconds)}{entry.fixed_fee && <small className="block">Фіксована плата</small>}</td>
            <td>{activityBillingLabel(entry)}</td>
            <td><div className="flex gap-1">
              {!readOnly && canChangeActivity(hasPermission, user?.id, entry, "update") && <button type="button"
                className="grid size-11 place-items-center rounded-lg hover:bg-canvas-soft" aria-label="Редагувати активність"
                onClick={() => { setActionError(""); setEditing(entry); }}><Pencil className="size-4" /></button>}
              {!readOnly && canChangeActivity(hasPermission, user?.id, entry, "delete") && <button type="button"
                className="grid size-11 place-items-center rounded-lg text-danger hover:bg-red-50" aria-label="Видалити активність"
                onClick={() => { setActionError(""); setDeleting(entry); }}><Trash2 className="size-4" /></button>}
            </div></td>
          </tr>)}</tbody>
        </DataTable>
      </div>
      <TablePagination page={page} pageSize={pageSize} total={query.data.total} pending={query.isFetching} onPage={onPage} />
    </Card>
    {editing && <ActivityEditDialog activity={editing} pending={mutations.update.isPending} error={actionError} onClose={() => setEditing(null)} onSubmit={update} />}
    {deleting && <ConfirmDialog open title="Видалити активність?" description={actionError || "Запис часу буде видалено, а підсумки перераховано."}
      confirmLabel="Видалити" danger isPending={mutations.remove.isPending} onClose={() => setDeleting(null)} onConfirm={remove} />}
  </>;
}
