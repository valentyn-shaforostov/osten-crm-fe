import { List, Plus, Settings2 } from "lucide-react";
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
import { ProjectCatalogsPage } from "@/features/projects/pages/ProjectCatalogsPage";
import { useUsers } from "@/features/users/hooks/useUsers";
import { errorMessage } from "@/lib/api-data";

const defaults = { search: "", client_id: "", initiator_id: "", manager_id: "", practice_id: "", stage_id: "", status: "", is_billable: "", is_archived: "false", sort: "created_at", order: "desc", page: 1, page_size: 20 };
export function ProjectsPage() {
  const { hasPermission } = useAuth(); const navigate = useNavigate(); const [params, setParams] = useSearchParams();
  const catalogsView = params.get("view") === "catalogs" && hasPermission("projects.manage_catalogs");
  const filters = useMemo(() => ({ ...defaults, ...Object.fromEntries([...params].filter(([key]) => key in defaults)), page: Math.max(1, Number(params.get("page")) || 1) }), [params]);
  const [search, setSearch] = useState(filters.search); const [creating, setCreating] = useState(false); const [notice, setNotice] = useState(null);
  const projects = useProjects(filters); const clients = useClients({ is_archived: false, page_size: 100, sort: "name", order: "asc" }); const users = useUsers({ is_active: true, page_size: 100 }); const practices = useProjectCatalog("practices", { is_active: true, page_size: 100 }); const stages = useProjectCatalog("stages", { is_active: true, page_size: 100 }); const mutations = useProjectMutations();
  const patch = (changes) => setParams((current) => { const next = new URLSearchParams(current); Object.entries(changes).forEach(([key, value]) => { if (value === "" || value == null || (key === "page" && Number(value) === 1)) next.delete(key); else next.set(key, value); }); return next; }, { replace: true });
  useEffect(() => { const timer = window.setTimeout(() => search !== filters.search && patch({ search, page: 1 }), 350); return () => window.clearTimeout(timer); }, [search, filters.search]); // eslint-disable-line react-hooks/exhaustive-deps
  const change = (key, value) => { if (key === "sorting") { const [sort, order] = value.split(":"); patch({ sort, order, page: 1 }); } else patch({ [key]: value, page: 1 }); };
  const create = async (data) => { try { const project = await mutations.create.mutateAsync(data); setCreating(false); setNotice({ text: "Проєкт створено." }); if (project?.id) navigate(`/projects/${project.id}`); } catch (error) { setNotice({ kind: "error", text: errorMessage(error, "Не вдалося створити проєкт") }); throw error; } };
  const totalPages = Math.max(1, Math.ceil((projects.data?.total || 0) / filters.page_size));
  return <section className="space-y-5"><header className="flex flex-wrap items-center justify-between gap-4"><div><h1 className="text-3xl font-extrabold">Проєкти</h1><p className="mt-1 text-sm text-copy-muted">{catalogsView ? "Налаштування практик і стадій" : "Юридичні проєкти фірми"}</p></div>{!catalogsView && hasPermission("projects.create") && <Button onClick={() => setCreating(true)}><Plus className="size-4" />Створити проєкт</Button>}</header>{hasPermission("projects.manage_catalogs") && <nav className="flex gap-1 border-b border-outline" aria-label="Розділи проєктів"><button type="button" onClick={() => setParams((current) => { const next = new URLSearchParams(current); next.delete("view"); return next; }, { replace: true })} className={`inline-flex items-center gap-2 border-b-2 px-3 py-2 text-sm font-semibold ${catalogsView ? "border-transparent text-copy-muted" : "border-ink text-ink"}`}><List className="size-4" />Список проєктів</button><button type="button" onClick={() => setParams({ view: "catalogs" }, { replace: true })} className={`inline-flex items-center gap-2 border-b-2 px-3 py-2 text-sm font-semibold ${catalogsView ? "border-ink text-ink" : "border-transparent text-copy-muted"}`}><Settings2 className="size-4" />Практики та стадії</button></nav>}{catalogsView ? <ProjectCatalogsPage embedded /> : <><Notice kind={notice?.kind}>{notice?.text}</Notice><Card><ProjectFilters filters={filters} search={search} clients={clients.data?.items || []} users={users.data?.items || []} practices={practices.data?.items || []} stages={stages.data?.items || []} onSearch={setSearch} onChange={change} />{projects.isPending ? <BrandLoader label="Завантажуємо проєкти…" /> : projects.isError ? <div className="p-14 text-center"><p className="text-danger">{errorMessage(projects.error, "Не вдалося завантажити проєкти")}</p><Button className="mt-3" variant="outline" onClick={() => projects.refetch()}>Спробувати ще</Button></div> : <ProjectsTable projects={projects.data.items} />}{!projects.isPending && !projects.isError && projects.data.total > filters.page_size && <div className="flex items-center justify-between border-t border-outline p-4 text-sm"><span>Сторінка {filters.page} з {totalPages}</span><div className="flex gap-2"><Button size="sm" variant="outline" disabled={filters.page <= 1} onClick={() => patch({ page: filters.page - 1 })}>Назад</Button><Button size="sm" variant="outline" disabled={filters.page >= totalPages} onClick={() => patch({ page: filters.page + 1 })}>Далі</Button></div></div>}</Card></>}<Modal open={creating} title="Новий проєкт" onClose={() => setCreating(false)}><ProjectForm onSubmit={create} onCancel={() => setCreating(false)} isPending={mutations.create.isPending} submitLabel="Створити" /></Modal></section>;
}
