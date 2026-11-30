import { Check, ChevronDown, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

const label = (tag) => [tag.display_code || tag.code, tag.name].filter(Boolean).join(". ");

export function PracticeTagsMultiSelect({ tags = [], value = [], disabled, isLoading, onChange }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  useEffect(() => { const close = (event) => !root.current?.contains(event.target) && setOpen(false); document.addEventListener("mousedown", close); return () => document.removeEventListener("mousedown", close); }, []);
  const selected = value.map((id) => tags.find((tag) => tag.id === id)).filter(Boolean);
  const options = tags.filter((tag) => tag.is_active !== false || value.includes(tag.id));
  const toggle = (id) => onChange(value.includes(id) ? value.filter((item) => item !== id) : [...value, id]);
  const placeholder = disabled ? "Спочатку оберіть практику" : isLoading ? "Завантажуємо теги…" : options.length ? "Оберіть теги" : "Для цієї практики ще немає тегів";
  return <div ref={root} className="relative">
    <div className={`min-h-11 rounded-xl border border-outline bg-surface px-2 py-1.5 ${disabled ? "opacity-60" : ""}`}>
      <div className="flex flex-wrap items-center gap-1.5">{selected.map((tag) => <span key={tag.id} className="inline-flex max-w-full items-center gap-1 rounded-lg bg-lime-soft px-2 py-1 text-xs font-semibold"><span className="truncate">{label(tag)}{tag.is_active === false ? " (Неактивний)" : ""}</span>{!disabled && <button type="button" aria-label={`Видалити ${label(tag)}`} onClick={() => toggle(tag.id)}><X className="size-3.5" /></button>}</span>)}
        <button type="button" disabled={disabled || isLoading || !options.length} onClick={() => setOpen((current) => !current)} className="flex min-w-40 flex-1 items-center justify-between gap-2 px-1.5 py-1 text-left text-sm text-copy-muted"><span>{selected.length ? "Додати тег" : placeholder}</span><ChevronDown className="size-4 shrink-0" /></button>
        {value.length > 0 && !disabled && <Button type="button" size="sm" variant="ghost" onClick={() => onChange([])}>Очистити</Button>}
      </div>
    </div>
    {open && <div role="listbox" aria-multiselectable="true" className="crm-suggestions absolute inset-x-0 top-[calc(100%+6px)] z-40 max-h-64 overflow-y-auto rounded-xl border border-outline bg-surface p-1.5 shadow-xl">{options.map((tag) => <button type="button" role="option" aria-selected={value.includes(tag.id)} key={tag.id} disabled={tag.is_active === false && !value.includes(tag.id)} onClick={() => toggle(tag.id)} className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-canvas-soft disabled:opacity-60"><span>{label(tag)}{tag.is_active === false ? " — Неактивний" : ""}</span>{value.includes(tag.id) && <Check className="size-4 shrink-0" />}</button>)}</div>}
  </div>;
}
