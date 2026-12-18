import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { getClients } from "@/features/clients/api/clients.api";
import { getUsers } from "@/features/users/api/users.api";
import { getProjects } from "@/features/projects/api/projects.api";
import { getCatalog } from "@/features/projects/api/catalogs.api";
import { personName } from "@/features/projects/utils/projectLabels";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { TablePagination } from "@/components/ui/table-pagination";
import { QueryState } from "./shared";
import { fieldLabels, pageSize, touch, uuidPattern } from "./model";

const directories = {
  project: ["projects.view", getProjects, { is_archived: false }],
  client: ["clients.view", getClients, { is_archived: false }],
  employee: ["users.view", getUsers, { is_active: true }],
  manager: ["users.view", getUsers, { is_active: true }],
  initiator: ["users.view", getUsers, { is_active: true }],
  practice: ["projects.view", () => getCatalog("practices", { is_active: true })],
  stage: ["projects.view", () => getCatalog("stages", { is_active: true })],
  tag: ["projects.view", () => getCatalog("practiceTags", { is_active: true })],
};

export function DirectoryPicker({ field, onPick, practiceId, historical = false, label = fieldLabels[field] }) {
  const { hasPermission } = useAuth();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(1);
  const [uuid, setUuid] = useState("");
  const [selected, setSelected] = useState("");
  const [permission, load, filters] = directories[field];
  const historicalEmployee = historical && ["manager", "initiator", "employee"].includes(field);
  const remoteSearch = Boolean(filters);
  useEffect(() => {
    const timer = setTimeout(() => { setTerm(search.trim()); setPage(1); }, 250);
    return () => clearTimeout(timer);
  }, [search]);
  const query = useQuery({
    queryKey: ["import-directory", field, historicalEmployee, remoteSearch ? term : "", remoteSearch ? page : 1],
    queryFn: () => load(filters ? { ...filters, ...(historicalEmployee ? { is_active: undefined } : {}), search: term || undefined, page, page_size: pageSize } : undefined),
    enabled: open && hasPermission(permission), retry: false,
  });
  function choose(id, name) {
    onPick(id, name);
    setOpen(false);
    setSelected("");
    setUuid("");
  }
  return <div className="min-w-0 space-y-2">
    <Button className={touch} variant="outline" aria-expanded={open} onClick={() => setOpen(!open)}>
      {open ? "Закрити довідник" : "Вибрати запис CRM"}
    </Button>
    {open && <>
      {hasPermission(permission) && <>
        <Input className={touch} aria-label={`Пошук у довіднику · ${label}`} value={search} maxLength={255}
          placeholder="Пошук у довіднику" onChange={(e) => { setSearch(e.target.value); setSelected(""); }} />
        <QueryState query={query}>{(data) => {
          const options = data.items
            .filter((item) => field !== "tag" || !practiceId || item.practice_id === practiceId)
            .map((item) => ({ id: item.id, name: `${item.name || personName(item)}${historicalEmployee && item.is_active === false ? " · Неактивний співробітник" : ""}` }))
            .filter((item) => remoteSearch || item.name.toLocaleLowerCase("uk").includes(term.toLocaleLowerCase("uk")));
          const choice = options.find((item) => item.id === selected);
          return <div className="space-y-2">
            <Select className={touch} aria-label={`Запис CRM · ${label}`} value={choice ? selected : ""} onChange={(e) => setSelected(e.target.value)}>
              <option value="">{options.length ? "Виберіть запис" : "Записів не знайдено"}</option>
              {options.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.id.slice(0, 8)}</option>)}
            </Select>
            {choice && <Button variant="outline" onClick={() => choose(choice.id, choice.name)}>Вибрати</Button>}
            {remoteSearch && <TablePagination page={page} pageSize={pageSize} total={data.total} onPage={setPage} />}
          </div>;
        }}</QueryState>
      </>}
      <div className="flex flex-wrap items-center gap-2">
        <Input aria-label={`UUID · ${label}`} className="min-h-11 max-w-80" placeholder="UUID наявного запису CRM"
          value={uuid} maxLength={36} onChange={(e) => setUuid(e.target.value.trim())} />
        <Button variant="outline" disabled={!uuidPattern.test(uuid)} onClick={() => choose(uuid, uuid)}>Вибрати за UUID</Button>
      </div>
    </>}
  </div>;
}
