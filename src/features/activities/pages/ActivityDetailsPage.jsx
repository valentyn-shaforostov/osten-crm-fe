import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { BrandLoader } from "@/components/common/BrandLoader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { zonedTime } from "@/features/calendar/utils/calendarDates";
import { getActivity, getActivityTypes } from "../api/activities.api";
import { ActivityEditDialog } from "../components/ActivityEditDialog";
import { useActivityMutations } from "../hooks/useActivities";
import { activityBillingLabel, activityDuration, canChangeActivity } from "../utils/activity";

export function ActivityDetailsPage() {
  const { activityId } = useParams();
  const { hasPermission, user } = useAuth();
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const query = useQuery({
    queryKey: ["activities", "detail", activityId],
    queryFn: ({ signal }) => getActivity(activityId, signal),
    retry: false,
  });
  const mutations = useActivityMutations(query.data);
  const types = useQuery({ queryKey: ["activity-types"], queryFn: ({ signal }) => getActivityTypes(signal),
    enabled: Boolean(query.data?.activity_type_id), retry: false });
  if (query.isPending) return <BrandLoader label="Завантажуємо активність…" />;
  if (query.isError) return <div className="space-y-3"><p role="alert">Активність недоступна.</p><Button variant="outline" onClick={() => query.refetch()}>Спробувати ще раз</Button></div>;
  const entry = query.data;
  const linkClass = "font-semibold underline underline-offset-4";
  const details = [
    ["Дата виконання", entry.activity_date], ["Співробітник", [entry.user?.last_name, entry.user?.first_name].filter(Boolean).join(" ")],
    ["Фактичний час", activityDuration(entry.duration_seconds)], ["Округлений час", activityDuration(entry.rounded_seconds)],
    ["Вид діяльності", types.data?.find(({ id }) => id === entry.activity_type_id)?.name],
    ["Фіксована плата", entry.fixed_fee == null ? null : entry.fixed_fee ? "Так" : "Ні"],
    ["Проєкт", entry.project ? <Link className={linkClass} to={`/projects/${entry.project.id}`}>{entry.project.name}</Link> : entry.project_id ? "Обмежений доступ" : "Без проєкту"],
    ["Клієнт", entry.client_id && hasPermission("clients.view") ? <Link className={linkClass} to={`/clients/${entry.client_id}`}>Відкрити клієнта</Link> : "Без клієнта"],
    ["Завдання", entry.task ? <Link className={linkClass} to={`/tasks/${entry.task.id}`}>{entry.task.title}</Link> : entry.task_id ? "Обмежений доступ" : "Без завдання"],
    ["Подія", entry.event_id && ["events.view", "events.view_all"].some(hasPermission) ? <Link className={linkClass} to={`/events/${entry.event_id}`}>Відкрити подію</Link> : "—"],
  ];
  if (entry.started_at) details.push(["Початок", zonedTime(entry.started_at)]);
  if (entry.ended_at) details.push(["Завершення", zonedTime(entry.ended_at)]);
  if (!entry.historical) details.push(["Оплачуваний час", activityBillingLabel(entry)]);
  if (hasPermission("finances.company.view")) details.push(
    ["Валюта", entry.currency], ["Оплачувана сума", entry.billable_amount], ["Неоплачувана сума", entry.non_billable_amount],
    ["Статус витрати", entry.expense_status],
    ...(entry.historical ? [
      ["Історичний інвойс", entry.historical_invoice],
      ["Історична оплачуваність проєкту", entry.historical_project_billable == null ? null : entry.historical_project_billable ? "Так" : "Ні"],
    ] : []),
  );
  return <section className="min-w-0 space-y-4">
    <Link className={linkClass} to="/activities">До активностей</Link>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="page-title">{entry.historical ? "Історична активність" : "Активність"}</h1>
      {canChangeActivity(hasPermission, user?.id, entry, "update") && <Button variant="outline"
        onClick={() => { setError(""); setEditing(true); }}>Редагувати активність</Button>}
    </div>
    <Card className="space-y-4 p-4 sm:p-6">
      <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{entry.description ?? "Опис не зазначено"}</p>
      <dl className="grid gap-4 sm:grid-cols-2">{details.map(([label, value]) => <div key={label} className="min-w-0 [overflow-wrap:anywhere]">
        <dt className="text-sm text-copy-muted">{label}</dt><dd>{value ?? "Не зазначено"}</dd>
      </div>)}</dl>
    </Card>
    {editing && <ActivityEditDialog activity={entry} pending={mutations.update.isPending} error={error} onClose={() => setEditing(false)}
      onSubmit={async (data) => {
        setError("");
        try {
          await mutations.update.mutateAsync(data);
          setEditing(false);
        } catch {
          setError("Не вдалося оновити активність. Перевірте поля та доступ до пов’язаних карток.");
        }
      }} />}
  </section>;
}
