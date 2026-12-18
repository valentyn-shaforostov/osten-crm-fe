import { useState } from "react";
import { Card } from "@/components/ui/card";
import { TablePagination } from "@/components/ui/table-pagination";
import { EventsTable } from "@/features/events/components/EventsTable";
import { useEvents } from "@/features/events/hooks/useEvents";
import { TasksTable } from "@/features/tasks/components/TasksTable";
import { useTasks } from "@/features/tasks/hooks/useTasks";
import { errorMessage } from "@/lib/api-data";

const pageSize = 20;

export function ClientWork({ clientId, type }) {
  return type === "tasks" ? <ClientTasks clientId={clientId} /> : <ClientEvents clientId={clientId} />;
}

function ClientTasks({ clientId }) {
  const [page, setPage] = useState(1);
  const [sorting, setSorting] = useState({ sort: "due_at", order: "asc" });
  const query = useTasks({ client_id: clientId, page, page_size: pageSize, ...sorting });
  if (query.isPending) return <p>Завантажуємо завдання…</p>;
  if (query.isError) return <p className="text-danger">{errorMessage(query.error)}</p>;
  return <Card className="min-w-0">
    <TasksTable tasks={query.data.items} {...sorting} onSort={(sort) => {
      setSorting({ sort, order: sorting.sort === sort && sorting.order === "asc" ? "desc" : "asc" });
      setPage(1);
    }} />
    <TablePagination page={page} pageSize={pageSize} total={query.data.total} onPage={setPage} />
  </Card>;
}

function ClientEvents({ clientId }) {
  const [page, setPage] = useState(1);
  const query = useEvents({ client_id: clientId, page, page_size: pageSize, sort: "starts_at", order: "asc", archived: false });
  return <EventsTable query={query} page={page} pageSize={pageSize} onPage={setPage} />;
}
