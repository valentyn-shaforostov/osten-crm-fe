import { Link } from "react-router-dom";
import { BrandLoader } from "@/components/common/BrandLoader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { TablePagination } from "@/components/ui/table-pagination";
import { errorMessage } from "@/lib/api-data";
import { reportDateTime } from "@/features/reports/utils/reportFormatting";
import { activityDuration } from "../utils/activity";

export function AllActivitiesTable({ query, page, pageSize, onPage }) {
  if (query.isPending) return <Card><BrandLoader label="Завантажуємо активності…" /></Card>;
  if (query.isError) return <Card className="p-6 text-center">
    <p role="alert" className="text-danger">{errorMessage(query.error, "Не вдалося завантажити активності")}</p>
    <Button variant="outline" className="mt-3" onClick={() => query.refetch()}>Повторити</Button>
  </Card>;
  const rows = query.data?.items || [];
  return <Card className="min-w-0 overflow-hidden">
    <div className="overflow-x-auto" role="region" aria-label="Активності всіх співробітників" tabIndex={0}>
      <DataTable className="data-table w-full text-left">
        <thead className="border-b border-outline bg-canvas-soft/60 text-xs text-copy-muted"><tr>
          {["Дата", "Співробітник", "Клієнт", "Проєкт", "Завдання", "Опис", "Початок", "Завершення", "Фактичний час"].map(label => <th key={label} scope="col">{label}</th>)}
        </tr></thead>
        <tbody>{rows.map(entry => <tr key={entry.time_entry_id} className="border-b border-outline last:border-0">
          <td><Link className="font-semibold underline underline-offset-4" to={`/activities/${entry.activity?.id || entry.time_entry_id}`}>{entry.work_date}</Link></td>
          <td>{entry.user?.name || "—"}</td>
          <td>{entry.client?.name || "—"}</td>
          <td>{entry.project?.name || "—"}</td>
          <td>{entry.task?.title || "—"}</td>
          <td className="max-w-72 whitespace-pre-wrap [overflow-wrap:anywhere]">{entry.description || "—"}</td>
          <td>{reportDateTime(entry.started_at)}</td>
          <td>{reportDateTime(entry.ended_at)}</td>
          <td>{activityDuration(entry.duration_seconds)}</td>
        </tr>)}</tbody>
      </DataTable>
    </div>
    {!rows.length && <p className="p-8 text-center text-sm text-copy-muted">За вибраний період активностей немає</p>}
    <TablePagination page={page} pageSize={pageSize} total={query.data?.total || 0} pending={query.isFetching} onPage={onPage} />
  </Card>;
}
