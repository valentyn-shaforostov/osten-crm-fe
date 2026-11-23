import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function NotificationPopover({ children, onClose, onReadAll, canReadAll, pending, error }) {
  const panel = useRef(null);
  const titleId = useId();
  useEffect(() => {
    const previousFocus = document.activeElement;
    panel.current?.focus();
    function keydown(event) {
      if (event.key === "Escape") { event.preventDefault(); onClose(); }
      if (event.key !== "Tab") return;
      const buttons = [...panel.current.querySelectorAll("button:not(:disabled), [href], [tabindex='0']")];
      const first = buttons[0];
      const last = buttons.at(-1);
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    }
    document.addEventListener("keydown", keydown);
    return () => { document.removeEventListener("keydown", keydown); previousFocus?.focus(); };
  }, [onClose]);
  return <div className="fixed inset-0 z-50" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={titleId} className="absolute right-2 top-16 flex max-h-[calc(100dvh-5rem)] w-[min(440px,calc(100vw-1rem))] flex-col overflow-hidden rounded-2xl border border-outline bg-surface text-ink shadow-xl outline-none sm:right-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline p-4">
        <h2 id={titleId} className="section-title ">Сповіщення</h2>
        <Button variant="ghost" size="icon" onClick={onClose} aria-label="Закрити сповіщення"><X className="size-4" /></Button>
        <Button className="h-auto whitespace-normal py-2 text-left text-xs" variant="ghost" size="sm" disabled={!canReadAll || pending} onClick={onReadAll}>Позначити всі як прочитані</Button>
      </div>
      {error && <p role="alert" className="px-4 py-2 text-sm text-danger">{error}</p>}
      <div className="min-h-0 overflow-y-auto overscroll-contain">{children}</div>
    </section>
  </div>;
}
