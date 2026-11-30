import { Check, Search, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { CURRENCIES, PAYMENT_STATUS_OPTIONS } from "@/features/invoices/utils/invoiceLabels";

export function AllInvoiceFilters({ filters, projects, clients, projectsLoading = false, clientsLoading = false, onProjectSearch = () => {}, onClientSearch = () => {}, onChange, onReset }) {
  return (
    <div className="space-y-3 border-b border-outline p-4">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SearchableFilter key={`project-${filters.project_id}`} label="Проєкт" placeholder="Пошук проєкту" value={filters.project_id} items={projects} loading={projectsLoading} itemLabel={(item) => item.name} itemSearch={(item) => `${item.project_number || ""} ${item.name || ""}`} onSearch={onProjectSearch} onChange={(value) => onChange("project_id", value)} />
        <SearchableFilter key={`client-${filters.client_id}`} label="Клієнт" placeholder="Пошук клієнта" value={filters.client_id} items={clients} loading={clientsLoading} itemLabel={(item) => item.name} itemSearch={(item) => `${item.name || ""} ${item.email || ""} ${item.phone || ""}`} onSearch={onClientSearch} onChange={(value) => onChange("client_id", value)} />
        <Select className="h-9" aria-label="Статус оплати" value={filters.payment_status} onChange={(event) => onChange("payment_status", event.target.value)}>
          <option value="">Усі статуси</option>
          {PAYMENT_STATUS_OPTIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
        </Select>
        <Select className="h-9" aria-label="Валюта" value={filters.currency} onChange={(event) => onChange("currency", event.target.value)}>
          <option value="">Усі валюти</option>
          {CURRENCIES.map((item) => <option key={item}>{item}</option>)}
        </Select>
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-3 sm:grid-cols-2 ">
        <DateFilter label="Виставлено від" value={filters.issue_date_from} onChange={(value) => onChange("issue_date_from", value)} />
        <DateFilter label="Виставлено до" value={filters.issue_date_to} onChange={(value) => onChange("issue_date_to", value)} />
        <DateFilter label="Оплата від" value={filters.due_date_from} onChange={(value) => onChange("due_date_from", value)} />
        <DateFilter label="Оплата до" value={filters.due_date_to} onChange={(value) => onChange("due_date_to", value)} />
        <Select className="h-9" aria-label="Сортування" value={`${filters.sort}:${filters.order}`} onChange={(event) => onChange("sorting", event.target.value)}>
          <option value="issue_date:desc">Спочатку нові</option>
          <option value="invoice_number:asc">За номером</option>
          <option value="amount:desc">За сумою</option>
          <option value="due_date:asc">За терміном оплати</option>
        </Select>
        <Button size="sm" variant="outline" className="h-9" onClick={onReset}>Скинути</Button>
      </div>
    </div>
  );
}

function DateFilter({ label, value, onChange }) {
  return <label className="space-y-1 text-[11px] font-semibold text-copy-muted"><span>{label}</span><Input className="h-9" type="date" value={value} onChange={(event) => onChange(event.target.value)} /></label>;
}

function SearchableFilter({ label, placeholder, value, items, loading, itemLabel, itemSearch, onSearch, onChange }) {
  const selected = items.find((item) => String(item.id) === String(value));
  const selectedLabel = selected ? itemLabel(selected) : "";
  const [query, setQuery] = useState(selectedLabel);
  const [open, setOpen] = useState(false);

  const results = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("uk-UA");
    return items.filter((item) => !normalized || itemSearch(item).toLocaleLowerCase("uk-UA").includes(normalized)).slice(0, 50);
  }, [itemSearch, items, query]);

  const choose = (item) => { setQuery(itemLabel(item)); setOpen(false); onChange(item.id); };
  const clear = () => { setQuery(""); setOpen(true); onSearch(""); onChange(""); };

  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-3 top-3 size-4 text-copy-faint" />
      <Input className="h-9 pl-9 pr-9" aria-label={label} placeholder={placeholder} value={query} autoComplete="off" onFocus={() => setOpen(true)} onBlur={() => window.setTimeout(() => setOpen(false), 100)} onChange={(event) => { setQuery(event.target.value); setOpen(true); onSearch(event.target.value); if (value) onChange(""); }} />
      {(query || value) && <button type="button" aria-label={`Очистити: ${label}`} className="absolute right-1 top-1 grid size-8 place-items-center rounded-lg text-copy-faint hover:bg-canvas-soft hover:text-ink" onMouseDown={(event) => event.preventDefault()} onClick={clear}><X className="size-4" /></button>}
      {open && <div className="crm-suggestions absolute inset-x-0 top-[calc(100%+5px)] z-40 max-h-60 overflow-y-auto rounded-xl border border-outline bg-surface p-1.5 shadow-xl">
        {loading ? <p className="px-3 py-3 text-xs text-copy-muted">Шукаємо…</p> : !results.length ? <p className="px-3 py-3 text-xs text-copy-muted">Нічого не знайдено</p> : results.map((item) => <button type="button" key={item.id} className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-canvas-soft" onMouseDown={(event) => event.preventDefault()} onClick={() => choose(item)}><span className="truncate">{itemLabel(item)}</span>{String(item.id) === String(value) && <Check className="size-4 shrink-0 text-lime-dark" />}</button>)}
      </div>}
    </div>
  );
}
