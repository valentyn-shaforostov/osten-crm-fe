import { ExportButton } from "@/features/exports/ExportButton";
import { activityColumns } from "@/features/exports/exportColumns";
import { getEventTimeEntries } from "@/features/events/api/events.api";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { apiClient } from "@/api/client";
import { BrandLoader } from "@/components/common/BrandLoader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { TablePagination } from "@/components/ui/table-pagination";
import { zonedDateKey } from "@/features/calendar/utils/calendarDates";
import { activityDuration } from "../utils/activity";

export function EventActivities({ eventId }) {
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ["activities", "event", eventId, page],
    queryFn: async ({ signal }) => {
      const { data } = await apiClient.get(`/events/${encodeURIComponent(eventId)}/time-entries`, { params: { page, page_size: 20 }, signal });
      return data;
    },
  });
  return <Card className="min-w-0 space-y-3 p-4 sm:p-6">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="section-title">Активності події</h2><ExportButton loadPage={params => getEventTimeEntries(eventId, params)} columns={activityColumns} filename="event_activities" /></div>
    {query.isPending && <BrandLoader label="Завантажуємо активності…" />}
    {query.isError && <div className="space-y-2"><p role="alert">Не вдалося завантажити активності події.</p>
      <Button variant="outline" onClick={() => query.refetch()}>Повторити</Button></div>}
    {query.data && <>
      {!query.data.items.length && <p className="text-sm text-copy-muted">Активностей ще немає.</p>}
      <ul className="divide-y divide-outline">
        {query.data.items.map((entry) => <li key={entry.id} className="space-y-1 py-3 [overflow-wrap:anywhere]">
          <Link className="font-semibold underline underline-offset-4" to={`/activities/${entry.id}`}>
            {entry.activity_date || zonedDateKey(entry.started_at) || "Активність"}
          </Link>
          <p className="whitespace-pre-wrap text-sm">{entry.description ?? "Опис не зазначено"}</p>
          <p className="text-sm text-copy-muted">{activityDuration(entry.duration_seconds)}</p>
        </li>)}
      </ul>
      <TablePagination page={page} pageSize={20} total={query.data.total} onPage={setPage} />
    </>}
  </Card>;
}
