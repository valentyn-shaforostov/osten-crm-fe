import { ExportButton } from "@/features/exports/ExportButton";
import { projectColumns } from "@/features/exports/exportColumns";
import { getProjects, getUnfinishedProjects } from "@/features/projects/api/projects.api";
import { TablePagination } from "@/components/ui/table-pagination";
import { Plus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { BrandLoader } from "@/components/common/BrandLoader";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useClients } from "@/features/clients/hooks/useClients";
import { ProjectFilters } from "@/features/projects/components/ProjectFilters";
import { ProjectForm } from "@/features/projects/components/ProjectForm";
import { ProjectsTable } from "@/features/projects/components/ProjectsTable";
import { useProjectCatalog } from "@/features/projects/hooks/useProjectCatalogs";
import { useProjectMutations, useProjects } from "@/features/projects/hooks/useProjects";
import { useUsers } from "@/features/users/hooks/useUsers";
import { errorMessage } from "@/lib/api-data";

const defaults = { search: "", client_id: "", initiator_id: "", manager_id: "", practice_id: "", stage_id: "", status: "unfinished", is_billable: "", is_archived: "false", sort: "created_at", order: "desc", page: 1, page_size: 20 };
export function ProjectsPage() {
  const { hasPermission } = useAuth(); const navigate = useNavigate(); const [params, setParams] = useSearchParams();
  const filters = useMemo(() => ({
    ...defaults,
    ...Object.fromEntries([...params].filter(([key]) => key in defaults)),
    status: (params.get("status") ?? defaults.status) || "all",
    page: Math.max(1, Math.trunc(Number(params.get("page"))) || 1),
    page_size: Math.min(100, Math.max(1, Math.trunc(Number(params.get("page_size"))) || defaults.page_size)),
  }), [params]);
  const [search, setSearch] = useState(filters.search); const [creating, setCreating] = useState(false); const [notice, setNotice] = useState(null);
  const { status, ...listFilters } = filters;
  const excludeCompleted = status === "unfinished";
  const projects = useProjects({ ...listFilters, status: excludeCompleted || status === "all" ? undefined : status }, { excludeCompleted });
  const clients = useClients({ is_archived: false, page_size: 100, sort: "name", order: "asc" }); const users = useUsers({ page_size: 100 }); const practices = useProjectCatalog("practices", { is_active: true, page_size: 100 }); const stages = useProjectCatalog("stages", { is_active: true, page_size: 100 }); const mutations = useProjectMutations();
  const patch = (changes) => setParams((current) => { const next = new URLSearchParams(current); Object.entries(changes).forEach(([key, value]) => { if (value === "" || value == null || (key === "page" && Number(value) === 1)) next.delete(key); else next.set(key, value); }); return next; }, { replace: true });
  useEffect(() => { const timer = window.setTimeout(() => search !== filters.search && patch({ search, page: 1 }), 350); return () => window.clearTimeout(timer); }, [search, filters.search]); // eslint-disable-line react-hooks/exhaustive-deps
  const change = (key, value) => { if (key === "sorting") { const [sort, order] = value.split(":"); patch({ sort, order, page: 1 }); } else patch({ [key]: value, page: 1 }); };
  const create = async (data) => { try { const project = await mutations.create.mutateAsync(data); setCreating(false); setNotice({ text: "Проєкт створено." }); if (project?.id) navigate(`/projects/${project.id}`); } catch (error) { setNotice({ kind: "error", text: errorMessage(error, "Не вдалося створити проєкт") }); throw error; } };

  return <section className="space-y-5"><header className="flex flex-wrap items-center justify-between gap-4"><div><h1 className="page-title  ">Проєкти</h1><p className="mt-1 text-sm text-copy-muted">Юридичні проєкти фірми</p></div>{hasPermission("projects.create") && <Button onClick={() => setCreating(true)}><Plus className="size-4" />Створити проєкт</Button>}</header><div className="flex justify-end"><ExportButton loadPage={(params, signal) => (excludeCompleted ? getUnfinishedProjects : getProjects)(params, { signal })} filters={{ ...listFilters, status: excludeCompleted || status === "all" ? undefined : status }} columns={projectColumns} filename="projects" /></div><Notice kind={notice?.kind}>{notice?.text}</Notice><Card><ProjectFilters filters={filters} search={search} clients={clients.data?.items || []} users={users.data?.items || []} practices={practices.data?.items || []} stages={stages.data?.items || []} onSearch={setSearch} onChange={change} />{projects.isPending ? <BrandLoader label="Завантажуємо проєкти…" /> : projects.isError ? <div className="p-14 text-center"><p className="text-danger">{errorMessage(projects.error, "Не вдалося завантажити проєкти")}</p><Button className="mt-3" variant="outline" onClick={() => projects.refetch()}>Спробувати ще</Button></div> : <ProjectsTable projects={projects.data.items} />}{!projects.isPending && !projects.isError && (projects.data.total > filters.page_size || filters.page > 1) && <TablePagination page={filters.page} pageSize={filters.page_size} total={projects.data.total} pending={projects.isFetching} onPage={page => patch({ page })} />}</Card><Modal open={creating} title="Новий проєкт" onClose={() => setCreating(false)}><ProjectForm onSubmit={create} onCancel={() => setCreating(false)} isPending={mutations.create.isPending} submitLabel="Створити" /></Modal></section>;
}
