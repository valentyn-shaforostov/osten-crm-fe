import { CRM_TIME_ZONE } from "@/features/calendar/utils/calendarDates";
import { useEffect, useRef, useState } from "react";
import { Upload } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Notice } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { uploadImport } from "./api";
import { fileError, importError, importPanel, importsPath, touch } from "./model";

export function UploadForm({ onClose, kind = "projects", basePath = importsPath }) {
  const navigate = useNavigate();
  const [source, setSource] = useState("legacy-crm");
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [drag, setDrag] = useState(false);
  const input = useRef(null);
  const lock = useRef(false);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  function pick(next) {
    if (!next) return;
    const failure = fileError(next);
    setFile(failure ? null : next);
    setError(failure);
    if (input.current) input.current.value = "";
  }

  async function submit(e) {
    e.preventDefault();
    if (lock.current || !file || !/^[a-z0-9][a-z0-9._-]{0,63}$/.test(source)) return;
    lock.current = true;
    setPending(true);
    setError("");
    try {
      const { batch, repeated } = await uploadImport(kind, file, source);
      if (mounted.current) navigate(`${basePath}/${batch.id}`, { state: { upload: repeated ? "repeat" : "created" } });
    } catch (failure) {
      if (mounted.current) setError(importError(failure));
    } finally {
      lock.current = false;
      if (mounted.current) setPending(false);
    }
  }

  return <Card className={importPanel}>
    <h3 className="section-title">Завантаження Excel</h3>
    <form className="space-y-4" onSubmit={submit}>
      <Field label="Джерело даних">
        <Input className={`${touch} sm:max-w-80`} required value={source} maxLength={64}
          pattern={"[a-z0-9][a-z0-9._\\-]*"} disabled={pending} onChange={(e) => setSource(e.target.value)} />
      </Field>
      {kind === "tasks-events" && <p className="text-sm">Часовий пояс подій: {CRM_TIME_ZONE}</p>}
      <p className="text-xs text-copy-muted">Латинські малі літери, цифри, крапка, дефіс або підкреслення. Почніть з літери або цифри.</p>
      <div className={`space-y-3 rounded-xl border border-dashed p-4 ${drag ? "border-ink bg-lime-soft" : "border-outline bg-canvas-soft"}`}
        onDragOver={(e) => { e.preventDefault(); if (!pending) setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); if (!pending) pick(e.dataTransfer.files[0]); }}>
        <div className="flex items-center gap-2 text-sm font-semibold"><Upload size={18} /> Перетягніть книгу Excel сюди</div>
        <p className="text-xs text-copy-muted">XLSX · до 2 МіБ · до {kind === "activities" ? 3000 : kind === "tasks-events" ? 1500 : 1000} рядків</p>
        <input ref={input} type="file" accept=".xlsx" hidden onChange={(e) => pick(e.target.files[0])} />
        <Button variant="outline" className={touch} disabled={pending} onClick={() => input.current.click()}>Вибрати файл</Button>
        {file && <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="min-w-0 break-all">{file.name} · {new Intl.NumberFormat("uk-UA", { maximumFractionDigits: 1 }).format(file.size / 1024)} КіБ</span>
          <Button variant="ghost" disabled={pending} onClick={() => { setFile(null); setError(""); }}>Скасувати вибір</Button>
        </div>}
      </div>
      <Notice kind="error">{error}</Notice>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" disabled={pending} onClick={onClose}>Закрити форму</Button>
        <Button type="submit" disabled={!file || pending}>{pending ? "Завантажуємо…" : "Завантажити XLSX"}</Button>
      </div>
    </form>
  </Card>;
}
