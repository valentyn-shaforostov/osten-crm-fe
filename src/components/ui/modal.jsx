import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { DialogSurface } from "./dialog-surface";

export function Modal({ open, ...props }) {
  return open ? <OpenModal {...props} /> : null;
}

function OpenModal({ title, children, onClose, className, dismissible = true, protectChanges = true }) {
  const titleId = useId();
  const changed = useRef(false);

  useEffect(() => {
    function beforeUnload(event) {
      if (!changed.current) return;
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, []);

  function dismiss() {
    if (!dismissible) return;
    if (changed.current && !window.confirm("Закрити без збереження змін?")) return;
    onClose();
  }

  return (
    <DialogSurface className={cn("crm-modal max-w-xl", className)} aria-labelledby={titleId} onDismiss={dismiss}>
      <header className="dialog-heading flex items-center justify-between gap-3 border-b border-outline">
        <h2 id={titleId} className="section-title min-w-0">{title}</h2>
        <button type="button" aria-label="Закрити" onClick={dismiss} disabled={!dismissible} className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-canvas-soft">
          <X className="size-5" />
        </button>
      </header>
      <div className="dialog-body" onChangeCapture={(event) => {
        if (protectChanges && event.target.closest("form")) changed.current = true;
      }}>
        {children}
      </div>
    </DialogSurface>
  );
}
