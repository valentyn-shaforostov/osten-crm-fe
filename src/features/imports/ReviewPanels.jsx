import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/field";
import { readImportPages } from "./api";
import { groupMatchesRow, importPanel, issueText, tagIssues, touch } from "./model";
import { DirectoryPicker } from "./DirectoryPicker";
import { CatalogNames } from "./References";
import { QueryState } from "./shared";

export function TagExceptions({ id, revision, inventory, pending, save, feedback, editRow }) {
  const [choices, setChoices] = useState({});
  const query = useQuery({
    queryKey: ["imports", id, "tag-groups", revision],
    queryFn: ({ signal }) => readImportPages(id, "candidates", { field: "tag" }, signal, revision),
    retry: false,
  });

  return <Card className={importPanel}>
    <h3 className="section-title">Невирішені теги</h3>
    {feedback}
    <QueryState query={inventory}>{(rows) => <QueryState query={query}>{(groups) => {
      const exceptions = rows.filter((row) => row.status === "needs_mapping" && tagIssues(row).length);
      const byGroup = groups.map((group) => ({
        group,
        related: rows.filter((row) => groupMatchesRow(group, row, "Теги")),
        affected: exceptions.filter((row) => groupMatchesRow(group, row, "Теги")),
      })).filter(({ affected }) => affected.length);
      const ungrouped = exceptions.filter((row) => !byGroup.some(({ affected }) => affected.includes(row)));
      const selected = byGroup.filter(({ group }) => choices[group.group_id]);
      const map = (groupsToMap) => save("mappings", revision, {
        changes: groupsToMap.map(({ group }) => ({ group_id: group.group_id, target_id: choices[group.group_id].id })),
      }, undefined, () => setChoices({}), "tag-exceptions");
      return <>
        {selected.length > 1 && <Button className={touch} disabled={pending} onClick={() => map(selected)}>
          Застосувати вибрані зіставлення · {selected.length}
        </Button>}
        {!exceptions.length && <p className="text-sm text-copy-muted">Невирішених тегів немає.</p>}
        <div className="grid gap-3 xl:grid-cols-2">
          {byGroup.map(({ group, related, affected }) => <TagGroup key={group.group_id} group={group} related={related} rows={affected}
            choice={choices[group.group_id]} setChoice={(choice) => setChoices((current) => ({ ...current, [group.group_id]: choice }))}
            pending={pending} editRow={editRow} onMap={() => map([{ group }])}
            onOmit={() => save("omit-tags", revision, { rows: affected }, undefined, undefined, "tag-exceptions")} />)}
        </div>
        {ungrouped.map((row) => <Button key={row.excel_row} variant="outline" disabled={pending || !editRow} onClick={() => editRow(row)}>
          Рядок {row.excel_row} · {row.draft.name}
        </Button>)}
      </>;
    }}</QueryState>}</QueryState>
  </Card>;
}

function TagGroup({ group, related, rows, choice, setChoice, onMap, onOmit, pending, editRow }) {
  const practiceIds = [...new Set(rows.map((row) => row.draft.practice_id))];
  const practiceId = practiceIds.length === 1 ? practiceIds[0] : null;
  const reasons = [...new Set(rows.flatMap(tagIssues).map((issue) => issue.code))];
  const current = group.candidates.find((candidate) => candidate.id === group.target_id);
  return <article className="min-w-0 space-y-3 rounded-xl border border-outline p-3 [overflow-wrap:anywhere]">
    <h4 className="font-semibold">{group.source_value}</h4>
    <p className="text-sm">Вихідна практика · {group.source_practice || "—"}</p>
    <p className="text-sm">Пов’язані проєкти · {group.row_count} · потребують рішення {rows.length}</p>
    <p className="text-sm text-copy-muted">{reasons.map(issueText).join(" · ")}</p>
    <p className="text-sm">Поточне рішення · {current?.name || group.target_id || "Очікує уточнення"}</p>
    <fieldset disabled={pending} className="min-w-0 space-y-2">
      <Select className={touch} aria-label={`Тег · ${group.source_value} · ${group.source_practice || "Без практики"}`}
        value={choice?.id || ""} onChange={(event) => setChoice(group.candidates.find((item) => item.id === event.target.value) || null)}>
        <option value="">Оберіть тег</option>
        {choice && !group.candidates.some((item) => item.id === choice.id) && <option value={choice.id}>{choice.name}</option>}
        {group.candidates.map((item) => <option key={item.id} value={item.id} disabled={!item.available}>
          {[item.code, item.name, item.id.slice(0, 8)].filter(Boolean).join(" · ")}
        </option>)}
      </Select>
      {practiceId && <p className="text-sm text-copy-muted">Практика CRM · <CatalogNames kind="practices" ids={[practiceId]} /></p>}
      {practiceId && <DirectoryPicker field="tag" practiceId={practiceId} onPick={(id, name) => setChoice({ id, name })} />}
      <div className="flex flex-wrap gap-2">
        <Button className={touch} disabled={!choice} onClick={onMap}>Зіставити з наявним тегом</Button>
        <Button className={touch} variant="outline" onClick={onOmit}>Імпортувати без тегу</Button>
      </div>
    </fieldset>
    <details>
      <summary className="cursor-pointer text-sm font-semibold">Переглянути пов’язані проєкти</summary>
      <ul className="mt-2 space-y-1">{related.map((row) => <li key={row.excel_row}>
        {editRow && !["imported", "already_imported", "skipped"].includes(row.status)
          ? <Button className={touch} variant="ghost" disabled={pending} onClick={() => editRow(row)}>{row.excel_row} · {row.draft.name}</Button>
          : <span>{row.excel_row} · {row.draft.name}</span>}
      </li>)}</ul>
    </details>
  </article>;
}
