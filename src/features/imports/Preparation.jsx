import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Notice, Select } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { TablePagination } from "@/components/ui/table-pagination";
import { DirectoryPicker } from "./DirectoryPicker";
import { fieldLabels, groupMatchesRow, importPanel, pageSize, policies, touch } from "./model";
import { QueryState } from "./shared";
import { readImportPages } from "./api";
import { EmployeeName } from "./References";
import { useImportRead } from "./queries";

const matches = { exact: "Точний збіг", variant: "Схожа назва", code: "Збіг коду" };
const fields = ["client", "manager", "initiator", "practice", "tag"];

export function Mappings({ id, batch, draft, edit, clear, save, pending, enabled }) {
  const [field, setField] = useState("client");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [all, setAll] = useState(false);
  const query = useImportRead(id, "candidates", { field, page, page_size: pageSize }, enabled);
  const changes = Object.entries(draft?.values || {});
  return <Card className={importPanel}>
    <h3 className="section-title">Групові зіставлення</h3>
    <p className="text-sm text-copy-muted">Вибір застосовується до всіх рядків з однаковим вихідним значенням. Для окремого рядка можна встановити власне призначення.</p>
    <div className="grid gap-2 sm:grid-cols-2">
      <Select aria-label="Поле зіставлення" className={touch} value={field} onChange={(e) => { setField(e.target.value); setPage(1); setSearch(""); }}>
        {fields.map((key) => <option key={key} value={key}>{fieldLabels[key]}</option>)}
      </Select>
      <Input className={touch} aria-label="Пошук на сторінці зіставлень" placeholder="Пошук на цій сторінці"
        value={search} onChange={(e) => setSearch(e.target.value)} />
    </div>
    <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /> Показати всі групи на сторінці</label>
    <QueryState query={query}>{(data) => {
      const items = data.items.filter((group) => (all || !group.target_id || draft?.values[group.group_id]) && (group.source_value || "Порожнє значення").toLocaleLowerCase("uk").includes(search.trim().toLocaleLowerCase("uk")));
      return <>
        {!items.length && <p className="text-sm text-copy-muted">Груп не знайдено.</p>}
        <div className="grid gap-3 xl:grid-cols-2">
          {items.map((group) => {
            const change = draft?.values[group.group_id];
            const value = change ? change.target_id : group.target_id;
            const candidate = group.candidates.find((item) => item.id === value);
            const set = (target_id, name) => edit("mappings", group.group_id, {
              target_id, name, source: group.source_value || "Порожнє значення", field: group.field,
            }, data.revision);
            return <article key={group.group_id} className="min-w-0 space-y-2 rounded-xl border border-outline p-3 break-words">
              <h4 className="font-semibold">{group.source_value || "Порожнє значення"}</h4>
              <p className="text-xs text-copy-muted">{group.row_count} рядків{group.source_practice && ` · ${group.source_practice}`}</p>
              {group.candidate_count > 1 && <p className="text-sm font-medium text-danger">Неоднозначний збіг · знайдено {group.candidate_count}</p>}
              {!group.candidate_count && <p className="text-sm text-copy-muted">{field === "client" ? "Клієнта не знайдено" : "Збігів не знайдено"}</p>}
              <p className="text-xs text-copy-muted break-all">Збережено · {group.candidates.find((item) => item.id === group.target_id)?.name || group.target_id || "Без призначення"}</p>
              <Select className={touch} aria-label={`Зіставлення · ${group.source_value || "Порожнє значення"}`}
                value={value || ""} onChange={(e) => set(e.target.value || null, group.candidates.find((item) => item.id === e.target.value)?.name)}>
                <option value="">Повернути до автоматичного зіставлення</option>
                {value && !candidate && <option value={value}>{change?.name || value}</option>}
                {group.candidates.map((item) => <option key={item.id} value={item.id} disabled={!item.available}>
                  {item.name} · {matches[item.match]} · {item.id.slice(0, 8)}{item.is_active === false ? " · Неактивний" : ""}{item.available ? "" : " · Недоступний"}
                </option>)}
              </Select>
              <DirectoryPicker field={field} historical onPick={set} />
            </article>;
          })}
        </div>
        <TablePagination page={page} pageSize={pageSize} total={data.total} onPage={setPage} />
      </>;
    }}</QueryState>
    {changes.length > 0 && <div className="space-y-3 border-t border-outline pt-3">
      <details className="text-sm">
        <summary className="cursor-pointer py-2 font-semibold">Підготовлені зміни · {changes.length}</summary>
        <ul className="space-y-1 break-words">{changes.map(([key, change]) => <li key={key}>
          {fieldLabels[change.field]} · {change.source} → {change.name || change.target_id || "Автоматичне зіставлення"}
        </li>)}</ul>
      </details>
      <div className="flex flex-wrap gap-2">
        <Button disabled={pending || changes.length > 1000} onClick={() => save("mappings", draft.revision, {
          changes: changes.map(([group_id, { target_id }]) => ({ group_id, target_id })),
        })}>Застосувати зіставлення</Button>
        <Button variant="outline" disabled={pending} onClick={() => clear("mappings")}>Скинути зміни</Button>
      </div>
      {changes.length > 1000 && <Notice kind="error">За один запит можна зберегти до 1000 зіставлень. Скиньте зміни й збережіть їх меншими групами.</Notice>}
      {draft.revision !== batch.revision && <p className="text-sm text-copy-muted">Чернетку підготовлено за попередньою версією партії.</p>}
    </div>}
  </Card>;
}

export function Rules({ batch, draft, edit, clear, save, pending }) {
  const rules = { ...batch.rules, ...draft?.values };
  return <div className="min-w-0 space-y-3 pt-3">
    <p className="text-sm text-copy-muted">Сервер бере статус і дату початку з Excel, зіставляє практики й теги та знаходить наявних клієнтів. Для порожнього ініціатора використовується керівник. Дата завершення та стадія можуть залишатися порожніми.</p>
    <Field label="Оплачуваність">
      <Select className={touch} value={rules.billable_policy || ""} onChange={(e) => edit("rules", "billable_policy", e.target.value, batch.revision)}>
        {!rules.billable_policy && <option value="">Визначає сервер під час підготовки</option>}
        {Object.entries(policies).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </Select>
    </Field>
    {draft && <div className="flex flex-wrap gap-2">
      <Button disabled={pending} onClick={() => save("rules", draft.revision, { rules })}>Зберегти параметри</Button>
      <Button variant="outline" onClick={() => clear("rules")}>Скинути зміни</Button>
    </div>}
  </div>;
}

const inherit = "inherit";
const overrideFields = ["client", "manager", "initiator", "practice", "stage"];

export function RowEditor({ id, row, revision, draft, edit, save, pending, onClose, onDiscard, feedback, blocked }) {
  const key = `row-${row.excel_row}`;
  const override = { ...row.override, ...draft?.values };
  for (const field of Object.keys(override)) if (override[field] === inherit) delete override[field];

  function set(field, value) {
    edit(key, field, value, revision);
  }

  function assign(field, value, name) {
    set(field, value);
    setLabels((current) => ({ ...current, [field]: name }));
  }

  const [labels, setLabels] = useState({});
  const practiceId = Object.hasOwn(override, "practice_id") ? override.practice_id : row.draft.practice_id;
  const groups = useQuery({
    queryKey: ["imports", id, "row-candidates", revision],
    queryFn: ({ signal }) => readImportPages(id, "candidates", {}, signal, revision),
    retry: false,
  });
  const candidatesFor = (field) => groups.data?.find((group) => group.field === field
    && groupMatchesRow(group, row, field === "tag" ? "Теги" : fieldLabels[field]))?.candidates || [];

  return <Modal open title={`Рядок Excel ${row.excel_row}`} onClose={onClose} dismissible={!pending} protectChanges={false}>
    <fieldset disabled={pending} className="min-w-0 space-y-4">
      <p className="break-words font-medium">{row.draft.name || "Проєкт без назви"}</p>
      {feedback}
      {groups.isError && <QueryState query={groups}>{() => null}</QueryState>}
      {draft && <details className="text-sm">
        <summary className="cursor-pointer py-2 font-semibold">Збережені перевизначення рядка</summary>
        <ul className="space-y-1 break-all">
          {Object.entries(row.override || {}).map(([field, value]) => <li key={field}>
            {fieldLabels[field === "tag_ids" ? "tag" : field.replace(/_id$/, "")] || { excluded: "Виключення", is_billable: "Оплачуваність" }[field] || "Призначення"}
            {" · "}{typeof value === "boolean" ? value ? "Так" : "Ні" : value?.toString() || "Порожньо"}
          </li>)}
          {!Object.keys(row.override || {}).length && <li>Успадковані з партії</li>}
        </ul>
      </details>}
      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input type="checkbox" className="size-5 shrink-0" checked={Boolean(override.excluded)} onChange={(e) => set("excluded", e.target.checked)} />
        Виключити рядок з імпорту
      </label>
      {!override.excluded && <>
        {overrideFields.map((field) => {
          const name = `${field}_id`;
          const value = Object.hasOwn(override, name) ? override[name] : inherit;
          const candidates = candidatesFor(field);
          const employee = field === "manager" || field === "initiator";
          return <div className="space-y-2" key={field}>
            {employee && <p className="text-xs text-copy-muted">Підготовлено · <EmployeeName id={row.draft[name]}
              fallback={candidates.find((item) => item.id === row.draft[name])?.name}
              inactive={row.transformations.includes(`historical_${field}_inactive`)} /></p>}
            <Field label={fieldLabels[field]}>
              <Select className={touch} value={value ?? ""} onChange={(e) => {
                const next = e.target.value;
                if (next === inherit || !next) set(name, next || null);
                else assign(name, next, candidates.find((item) => item.id === next)?.name || next);
              }}>
                <option value={inherit}>Успадкувати призначення партії</option>
                <option value="">Залишити порожнім</option>
                {value && value !== inherit && !candidates.some((item) => item.id === value) && <option value={value}>{labels[name] || value}</option>}
                {candidates.map((item) => <option key={item.id} value={item.id} disabled={!item.available}>
                  {item.name} · {item.id.slice(0, 8)}{item.is_active === false ? " · Неактивний" : ""}
                </option>)}
              </Select>
            </Field>
            <DirectoryPicker field={field} historical onPick={(id, label) => assign(name, id, label)} />
          </div>;
        })}
        <div className="space-y-2">
          <p className="text-sm font-semibold">Теги</p>
          <p className="break-all text-xs">{override.tag_ids?.length ? override.tag_ids.map((id) => labels[id] || id).join(", ") : Object.hasOwn(override, "tag_ids") ? "Без тегів" : "Успадкувати теги партії"}</p>
          {override.tag_ids?.map((id) => <Button key={id} variant="outline" onClick={() => set("tag_ids", override.tag_ids.filter((tag) => tag !== id))}>
            Вилучити {id.slice(0, 8)}
          </Button>)}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => set("tag_ids", inherit)}>Успадкувати теги</Button>
            <Button variant="outline" onClick={() => set("tag_ids", [])}>Очистити теги</Button>
          </div>
          <DirectoryPicker field="tag" practiceId={practiceId} onPick={(id, label) => {
            set("tag_ids", [...new Set([...(override.tag_ids ?? row.draft.tag_ids ?? []), id])]);
            setLabels((current) => ({ ...current, [id]: label }));
          }} />
        </div>
        {[["omit_invalid_date", "Пропустити некоректну дату"], ["omit_invalid_advance", "Пропустити некоректну передплату"]].map(([field, label]) => (
          <label key={field} className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" checked={Boolean(override[field])} onChange={(e) => set(field, e.target.checked)} />{label}
          </label>
        ))}
        <Field label="Оплачуваність">
          <Select className={touch} value={Object.hasOwn(override, "is_billable") ? String(override.is_billable) : inherit}
            onChange={(e) => set("is_billable", { true: true, false: false, null: null, inherit }[e.target.value])}>
            <option value={inherit}>Успадкувати правило партії</option>
            <option value="true">Оплачуваний</option>
            <option value="false">Неоплачуваний</option>
            <option value="null">Не визначено</option>
          </Select>
        </Field>
      </>}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={onClose}>Закрити</Button>
        {draft && <Button variant="outline" onClick={onDiscard}>Скинути зміни</Button>}
        <Button disabled={blocked || !draft || override.tag_ids?.length > 100} onClick={() => save("override", draft.revision, { override }, row.excel_row, onClose)}>
          {override.excluded ? "Підтвердити виключення" : "Зберегти рядок"}
        </Button>
      </div>
    </fieldset>
  </Modal>;
}
