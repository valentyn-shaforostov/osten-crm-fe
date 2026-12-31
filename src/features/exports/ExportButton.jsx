import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { errorMessage } from "@/lib/api-data";
import { collectExportRows, createExportBlob, downloadExport } from "./exportData";

export function ExportButton({ loadPage, filters = {}, columns, filename, disabled = false }) {
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState("csv");
  const [selected, setSelected] = useState(() => columns.map(({ key }) => key));
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const controller = useRef(null);
  useEffect(() => () => controller.current?.abort(), []);
  const close = () => {
    controller.current?.abort();
    setOpen(false);
  };
  const start = async () => {
    if (controller.current || !selected.length) return;
    const active = new AbortController();
    controller.current = active;
    setBusy(true);
    setError("");
    setProgress(0);
    const chosen = columns.filter(({ key }) => selected.includes(key));
    try {
      const rows = await collectExportRows(loadPage, { ...filters }, { signal: active.signal, onProgress: setProgress });
      const blob = await createExportBlob(rows, chosen, format);
      if (active.signal.aborted) return;
      downloadExport(blob, filename, format);
      setOpen(false);
    } catch (failure) {
      if (!active.signal.aborted) setError(errorMessage(failure, "Не вдалося експортувати дані. Спробуйте ще раз."));
    } finally {
      if (controller.current === active) {
        controller.current = null;
        setBusy(false);
      }
    }
  };
  return <>
    <Button variant="outline" disabled={disabled || busy} onClick={() => { setError(""); setOpen(true); }}><Download className="size-4" />Експорт</Button>
    <Modal open={open} title="Експорт даних" onClose={close}>
      <div className="space-y-4">
        <p className="text-sm text-copy-muted">Буде вивантажено всі записи за поточними фільтрами та сортуванням, з усіх сторінок списку.</p>
        <fieldset disabled={busy} className="space-y-3">
          <legend className="mb-2 text-sm font-semibold">Формат файлу</legend>
          <div className="flex gap-5">{[["csv", "CSV"], ["xls", "Excel (XLS)"]].map(([value, label]) => <label key={value} className="flex items-center gap-2 text-sm"><input type="radio" name={`export-format-${filename}`} value={value} checked={format === value} onChange={() => setFormat(value)} />{label}</label>)}</div>
        </fieldset>
        <fieldset disabled={busy}>
          <legend className="mb-2 text-sm font-semibold">Колонки</legend>
          <Button size="sm" variant="ghost" onClick={() => setSelected(selected.length === columns.length ? [] : columns.map(({ key }) => key))}>{selected.length === columns.length ? "Зняти всі" : "Вибрати всі"}</Button>
          <div className="mt-2 grid max-h-64 gap-3 overflow-y-auto sm:grid-cols-2">{columns.map(({ key, label }) => <label key={key} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={selected.includes(key)} onChange={(event) => setSelected(current => event.target.checked ? [...current, key] : current.filter(value => value !== key))} />{label}</label>)}</div>
        </fieldset>
        {busy && <p role="status" className="text-sm">Підготовка файлу… Завантажено записів: {progress}</p>}
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2"><Button variant="outline" onClick={close}>Скасувати</Button><Button disabled={busy || !selected.length} onClick={start}><Download className="size-4" />{busy ? "Експортуємо…" : "Завантажити"}</Button></div>
      </div>
    </Modal>
  </>;
}
