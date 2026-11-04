import { Plus } from "lucide-react";
import { useState } from "react";
import { ProjectActivities } from "@/features/activities/components/ProjectActivities";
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
  const query = useTasks({ project_id: project.id, page: 1, page_size: 20, sort: "due_at", order: "asc" }); const mutations = useTaskMutations();
  const create = async (data) => { setError(""); try { await mutations.create.mutateAsync({ ...data, project_id: project.id }); setCreating(false); } catch (exception) { setError(errorMessage(exception)); throw exception; } };
  return <div className="space-y-8"><div className="space-y-4"><div className="flex items-center justify-between"><h2 className="text-xl font-bold">Завдання проєкту</h2>{hasPermission("tasks.create") && <Button onClick={() => setCreating(true)}><Plus className="size-4" />Створити завдання</Button>}</div>{error && <p className="text-sm text-danger">{error}</p>}<Card>{query.isPending ? <p className="p-10 text-center text-copy-muted">Завантажуємо завдання…</p> : query.isError ? <p className="p-10 text-center text-danger">Не вдалося завантажити завдання</p> : <TasksTable tasks={query.data.items} sort="due_at" order="asc" onSort={() => {}} />}</Card></div>{hasPermission("tasks.track_time") && <section className="space-y-4"><h2 className="text-xl font-bold">Активності проєкту</h2><ProjectActivities projectId={project.id} /></section>}<Modal open={creating} title="Створення завдання" onClose={() => setCreating(false)}><TaskForm initialProject={project} onSubmit={create} onCancel={() => setCreating(false)} isPending={mutations.create.isPending} /></Modal></div>;
}
