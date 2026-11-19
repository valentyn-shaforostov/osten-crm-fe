import { useEffect, useId, useRef, useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/field";
import { exportReport } from "../api/reports.api";
import { reportError } from "../utils/reportFormatting";
export function ReportExportMenu({
  path,
  filters,
  disabled = false,
  compact = false,
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [left, setLeft] = useState(0);
  const menuId = useId();
  const active = useRef(null);
  const menu = useRef(null);
  useEffect(() => () => active.current?.abort(), []);
  useEffect(() => {
    if (!open) return;
    const close = (e) => {
      if (!menu.current?.contains(e.target)) setOpen(false);
    };
    const escape = (event) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      menu.current?.querySelector("button")?.focus();
    };
    const resize = () => setOpen(false);
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape, true);
    window.addEventListener("resize", resize);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape, true);
      window.removeEventListener("resize", resize);
    };
  }, [open]);
  async function download(format) {
    if (active.current || disabled) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setError("");
    setOpen(false);
    try {
      await exportReport(path, filters, format, controller.signal);
    } catch (err) {
      if (!controller.signal.aborted) setError(reportError(err));
    } finally {
      if (!controller.signal.aborted) {
        active.current = null;
        setBusy(false);
      }
    }
  }
  return (
    <div className="space-y-2">
      <div ref={menu} className="relative w-fit">
        <Button
          size={compact ? "sm" : "default"}
          variant="outline"
          aria-expanded={open}
          aria-controls={menuId}
          disabled={busy || disabled}
          onClick={() => {
            const rect = menu.current.getBoundingClientRect();
            setLeft(
              Math.max(
                16,
                Math.min(rect.right - 208, window.innerWidth - 224),
              ) - rect.left,
            );
            setOpen((v) => !v);
          }}
        >
          <Download className="size-4" />
          {busy ? "Формування файлу…" : "Експорт"}
        </Button>
        {open && (
          <div
            id={menuId}
            role="group"
            aria-label="Формат експорту"
            style={{ left }}
            className="absolute z-30 mt-1 w-52 rounded-xl border border-outline bg-surface p-1 shadow-lg"
          >
            <button
              type="button"
              className="block w-full rounded-lg p-3 text-left text-sm hover:bg-canvas-soft"
              onClick={() => download("xlsx")}
            >
              Завантажити Excel
            </button>
            <button
              type="button"
              className="block w-full rounded-lg p-3 text-left text-sm hover:bg-canvas-soft"
              onClick={() => download("pdf")}
            >
              Завантажити PDF
            </button>
          </div>
        )}
      </div>
      {error && <Notice kind="error">{error}</Notice>}
    </div>
  );
}
