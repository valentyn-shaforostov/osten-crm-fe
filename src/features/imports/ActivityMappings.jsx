import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Select } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { TablePagination } from "@/components/ui/table-pagination";
import { expenseCategoriesApi } from "@/features/finances/api/finances.api";
import { getActivityTypes } from "@/features/activities/api/activities.api";
import { readImportPages } from "./api";
import { DirectoryPicker } from "./DirectoryPicker";
import { activityMappingFields, groupState } from "./activityModel";
import { importPanel, linkClass, pageSize } from "./model";
import { QueryState } from "./shared";

const filters = {
  pending: "Потребують рішення", automatic: "Автоматично зіставлені",
  manual: "Підтверджені вручну", all: "Усі відповідності",
};

export function ActivityMappings({ id, revision, disabled, onSave }) {
  const [filter, setFilter] = useState("pending");
  const [page, setPage] = useState(1);
  // The API paginates groups before filtering. Read the grouped inventory to count and page each status accurately.
  const query = useQuery({
    queryKey: ["imports", id, "activity-groups", revision],
    queryFn: ({ signal }) => readImportPages(id, "candidates", {}, signal, revision, 150),
    staleTime: Infinity,
    retry: false,
  });
  return <Card className={importPanel}>
    <h3 className="section-title">Зіставлення груп</h3>
    <Field label="Стан відповідності">
      <Select value={filter} onChange={(event) => { setFilter(event.target.value); setPage(1); }}>
        {Object.entries(filters).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </Select>
    </Field>
    <QueryState query={query}>{(groups) => {
      const visible = groups.filter((group) => filter === "all" || groupState(group) === filter);
      const current = Math.min(page, Math.max(1, Math.ceil(visible.length / pageSize)));
      return <>
        <p className="text-sm">Групи без відповідності: {groups.filter((group) => groupState(group) === "pending").length}</p>
        {!visible.length && <p className="text-sm text-copy-muted">За цим фільтром відповідностей немає.</p>}
        <ul className="grid gap-3 xl:grid-cols-2">
          {visible.slice((current - 1) * pageSize, current * pageSize).map((group) => <MappingCard key={`${revision}:${group.group_id}`}
            group={group} disabled={disabled} onSave={(target) => onSave("mappings", { changes: [{ group_id: group.group_id, target_id: target }] })} />)}
        </ul>
        <TablePagination page={current} pageSize={pageSize} total={visible.length} onPage={setPage} />
      </>;
    }}</QueryState>
  </Card>;
}

function MappingCard({ group, disabled, onSave }) {
  const [choice, setChoice] = useState("");
  const [choiceName, setChoiceName] = useState("");
  const [directory, setDirectory] = useState(false);
  const label = activityMappingFields[group.field];
  const current = group.candidates.find((item) => item.id === group.target_id);
  const canSearch = Object.hasOwn(activityMappingFields, group.field);
  const library = useQuery({ queryKey: ["activity-types"], queryFn: ({ signal }) => getActivityTypes(signal),
    enabled: group.field === "activity_type" && (directory || Boolean(group.target_id && !current && group.target_id !== group.create_type_id)),
  });
  const currentName = current?.name ?? library.data?.find(({ id }) => group.target_id === id)?.name
    ?? (group.target_id === group.create_type_id ? group.source_value : group.target_id);
  return <li className="min-w-0 space-y-3 rounded-xl border border-outline p-3 [overflow-wrap:anywhere] sm:p-4">
    <p className="text-sm text-copy-muted">{label} · {group.row_count} записів</p>
    <h4 className="font-semibold">{group.source_value}</h4>
    {group.source_client && <p className="text-sm">Клієнт у файлі · {group.source_client}</p>}
    <p className="text-sm">Відповідність CRM · {group.target_id ? currentName : "Потрібно вибрати"}
      {current?.is_active === false && " · Неактивний співробітник"}
      {group.target_id && group.target_id === group.create_type_id && " · буде створено під час імпорту"}
    </p>
    {!group.target_id && group.field === "employee" && <p className="text-sm text-copy-muted">
      Автоматичне зіставлення не визначило співробітника. Якщо картки немає, перевірте <Link className={linkClass} to="/users">список співробітників</Link>.
    </p>}
    <Field label="Виберіть відповідність CRM">
      <Select disabled={disabled} value={choice} onChange={(event) => {
        setChoice(event.target.value);
        setChoiceName(event.target.selectedOptions[0]?.textContent || "");
      }}>
        <option value="">Виберіть значення</option>
        {group.candidates.map((item) => <option key={item.id} value={item.id} disabled={!item.available}>
          {item.name}{item.is_active === false ? " · Неактивний співробітник" : ""}
        </option>)}
        {group.create_type_id && <option value={group.create_type_id}>Створити вид діяльності «{group.source_value}» під час імпорту</option>}
        {choice && !group.candidates.some(({ id }) => id === choice) && choice !== group.create_type_id &&
          <option value={choice}>{choiceName}</option>}
      </Select>
    </Field>
    <div className="flex flex-wrap gap-2">
      {canSearch && <Button variant="outline" disabled={disabled} aria-expanded={directory} onClick={() => setDirectory(!directory)}>
        {directory ? "Закрити пошук" : "Пошук у довіднику"}
      </Button>}
      <Button disabled={disabled || !choice} onClick={() => onSave(choice)}>Застосувати до групи</Button>
      {groupState(group) === "manual" && <Button variant="outline" disabled={disabled} onClick={() => onSave(null)}>Скинути вибір</Button>}
    </div>
    {directory && group.field === "expense_category" && <ExpenseCategorySearch onPick={(id, name) => { setChoice(id); setChoiceName(name); }} />}
    {directory && group.field !== "expense_category" && (group.field === "activity_type"
      ? <QueryState query={library}>{(types) => <ActivityTypeSearch types={types} onPick={(id, name) => { setChoice(id); setChoiceName(name); }} />}</QueryState>
      : <DirectoryPicker field={group.field} label={label} historical onPick={(id, name) => { setChoice(id); setChoiceName(name); }} />)}
  </li>;
}

function ActivityTypeSearch({ types, onPick }) {
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  useEffect(() => {
    const timeout = setTimeout(() => setTerm(search.trim().toLocaleLowerCase("uk")), 200);
    return () => clearTimeout(timeout);
  }, [search]);
  return <div className="space-y-2">
    <Input aria-label="Пошук виду діяльності" value={search} onChange={(event) => setSearch(event.target.value)} />
    <Select aria-label="Результати пошуку виду діяльності" value="" onChange={(event) => {
      if (event.target.value) onPick(event.target.value, event.target.selectedOptions[0].textContent);
    }}>
      <option value="">Виберіть запис із довідника</option>
      {types.filter(({ name }) => name.toLocaleLowerCase("uk").includes(term)).map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
    </Select>
  </div>;
}

function ExpenseCategorySearch({ onPick }) {
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ["imports", "expense-category-directory", page],
    queryFn: ({ signal }) => expenseCategoriesApi.list({ page, page_size: pageSize }, signal),
    retry: false,
  });
  return <QueryState query={query}>{(data) => <>
    <Select aria-label="Категорія витрат із довідника" value="" onChange={(event) => {
      if (event.target.value) onPick(event.target.value, event.target.selectedOptions[0].textContent);
    }}>
      <option value="">Виберіть категорію витрат</option>
      {data.items.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
    </Select>
    <TablePagination page={page} pageSize={pageSize} total={data.total} onPage={setPage} />
  </>}</QueryState>;
}
