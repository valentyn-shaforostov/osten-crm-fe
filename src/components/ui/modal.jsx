import { useId } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
export function Modal({ open, title, children, onClose, className }) {
  const titleId = useId();
  if (!open) return null;
  return createPortal(
    <div
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto overscroll-contain bg-ink/40 p-4"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          "my-4 max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain w-full max-w-xl rounded-[18px] border border-outline bg-surface p-6 shadow-2xl",
          className,
        )}
      >
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 id={titleId} className="section-title">
            {title}
          </h2>
          <button
            type="button"
            aria-label="Закрити"
            onClick={onClose}
            className="rounded-lg p-2 hover:bg-canvas-soft"
          >
            <X className="size-5" />
          </button>
        </div>
        {children}
      </section>
    </div>,
    document.body,
  );
}
