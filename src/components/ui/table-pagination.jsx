import { Button } from "./button";
import { Select } from "./field";

export function TablePagination({ page, pageSize, total = 0, onPage, onPageSize, pending = false }) {
  if (total <= pageSize && page <= 1) return null;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const start = total ? (page - 1) * pageSize + 1 : 0;
  return <nav aria-label="Пагінація таблиці" className="flex flex-wrap items-center justify-between gap-3 border-t border-outline p-4 text-sm">
    <p className="text-copy-muted">Показано {start}–{Math.min(page * pageSize, total)} із {total}</p>
    <div className="flex flex-wrap items-center gap-2">
      {onPageSize && <label className="flex items-center gap-2 text-xs text-copy-muted">Рядків на сторінці:<Select className="w-20" value={pageSize} disabled={pending} onChange={e => onPageSize(Number(e.target.value))}>{[...new Set([20, 25, 50, 100, pageSize])].sort((a,b) => a-b).map(n => <option key={n} value={n}>{n}</option>)}</Select></label>}
      <Button size="sm" variant="outline" disabled={pending || page <= 1} onClick={() => onPage(page - 1)}>Назад</Button>
      <span aria-live="polite" className="text-xs tabular-nums text-copy-muted">{page} / {pages}</span>
      <Button size="sm" variant="outline" disabled={pending || page >= pages} onClick={() => onPage(page + 1)}>Далі</Button>
    </div>
  </nav>;
}
