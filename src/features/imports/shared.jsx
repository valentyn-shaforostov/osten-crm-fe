import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Notice, Select } from "@/components/ui/field";
import { cn } from "@/lib/utils";
import { BrandLoader } from "@/components/common/BrandLoader";
import { importError, issueText, rowStates, importPanel, touch } from "./model";

export function QueryState({ query, children }) {
  if (query.isError) return <Card className={importPanel}>
    <Notice kind="error">{importError(query.error)}</Notice>
    <Button variant="outline" onClick={() => query.refetch()}>Спробувати ще раз</Button>
  </Card>;
  if (!query.data) return <BrandLoader label="Завантажуємо дані імпорту…" />;
  return children(query.data);
}

export function Metrics({ entries, className }) {
  return <dl className={cn("grid grid-cols-2 gap-2 sm:grid-cols-3 2xl:grid-cols-6", className)}>
    {entries.map(([label, value]) => <div key={label} className="min-w-0 rounded-xl border border-outline bg-surface p-3">
      <dt className="text-xs font-medium text-copy-muted">{label}</dt>
      <dd className="mt-1 text-xl font-bold tabular-nums text-ink">{value ?? "—"}</dd>
    </div>)}
  </dl>;
}

export function StatusFilter({ value, onChange }) {
  return <Select aria-label="Стан рядка" className={touch} value={value} onChange={(event) => onChange(event.target.value)}>
    <option value="">Усі стани</option>
    {Object.entries(rowStates).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
  </Select>;
}

export function Issues({ items }) {
  return items.length ? <ul className="space-y-1">{items.map(({ code, column }, index) =>
    <li key={`${code}-${column}-${index}`}>{issueText(code)}{column && ` · ${column}`}</li>)}</ul> : "—";
}

export function ImportTable({ label, headers, rows }) {
  if (!rows.length) return <p className="p-5 text-sm text-copy-muted">За цими умовами рядків немає.</p>;
  return <div className="max-w-full overflow-x-auto rounded-xl border border-outline" tabIndex={0} role="region" aria-label={label}>
    <table className="w-full min-w-max text-left text-sm">
      <thead className="bg-canvas-soft text-xs text-copy-muted"><tr>
        {headers.map((header) => <th scope="col" key={header} className="px-3 py-3">{header}</th>)}
      </tr></thead>
      <tbody className="divide-y divide-outline">
        {rows.map(({ id, cells }) => <tr key={id} id={`excel-row-${id}`} className="target:bg-lime-soft">
          {cells.map((value, i) => <td key={headers[i]} className="max-w-64 break-words px-3 py-3 align-top">{value ?? "—"}</td>)}
        </tr>)}
      </tbody>
    </table>
  </div>;
}

export function ImportResponsiveTable({ label, headers, rows }) {
  if (!rows.length) return <ImportTable label={label} headers={headers} rows={rows} />;
  return <>
    <div className="hidden lg:block"><ImportTable label={label} headers={headers} rows={rows} /></div>
    <ul className="space-y-2 lg:hidden" aria-label={label}>
      {rows.map(({ id, cells }) => <li key={id} className="rounded-xl border border-outline p-3 [overflow-wrap:anywhere]">
        <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
          {cells.map((value, index) => value != null && <div key={headers[index]} className={index === 1 || index === cells.length - 1 ? "col-span-2 min-w-0" : "min-w-0"}>
            <dt className="text-xs text-copy-muted">{headers[index]}</dt><dd>{value}</dd>
          </div>)}
        </dl>
      </li>)}
    </ul>
  </>;
}
