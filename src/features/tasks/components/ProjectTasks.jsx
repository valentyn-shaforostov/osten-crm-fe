import { ExportButton } from "@/features/exports/ExportButton";
import { taskColumns } from "@/features/exports/exportColumns";
import { getTasks } from "@/features/tasks/api/tasks.api";
import { TablePagination } from "@/components/ui/table-pagination";
import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { TaskForm } from "@/features/tasks/components/TaskForm";
import { TasksTable } from "@/features/tasks/components/TasksTable";
import { useTaskMutations, useTasks } from "@/features/tasks/hooks/useTasks";
import { errorMessage } from "@/lib/api-data";

export function ProjectTasks({ project }) {
  const { hasPermission } = useAuth(); const [creating, setCreating] = useState(false); const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState({ sort: "due_at", order: "asc" });
  const query = useTasks({ project_id: project.id, page, page_size: 20, ...sort }); const mutations = useTaskMutations();
  const create = async (data) => { setError(""); try { await mutations.create.mutateAsync(data); setCreating(false); } catch (exception) { setError(errorMessage(exception)); throw exception; } };
  return <div className="space-y-8"><div className="space-y-4"><div className="flex items-center justify-between"><h2 className="section-title  ">Завдання проєкту</h2>{hasPermission("tasks.create") && <Button onClick={() => setCreating(true)}><Plus className="size-4" />Створити завдання</Button>}</div><div className="flex justify-end"><ExportButton loadPage={(params, signal) => getTasks(params, { signal })} filters={{ project_id: project.id, ...sort }} columns={taskColumns} filename="project_tasks" /></div>{error && <p className="text-sm text-danger">{error}</p>}<Card>{query.isPending ? <p className="p-10 text-center text-copy-muted">Завантажуємо завдання…</p> : query.isError ? <p className="p-10 text-center text-danger">Не вдалося завантажити завдання</p> : <><TasksTable tasks={query.data.items} {...sort} onSort={(value) => { setPage(1); setSort({ sort: value, order: value === sort.sort && sort.order === "asc" ? "desc" : "asc" }); }} /><TablePagination page={page} pageSize={20} total={query.data.total} onPage={setPage} /></>}</Card></div><Modal open={creating} title="Створення завдання" onClose={() => setCreating(false)}><TaskForm initialProject={project} onSubmit={create} onCancel={() => setCreating(false)} isPending={mutations.create.isPending} /></Modal></div>;
}
