import { useId } from "react";
import { Button } from "@/components/ui/button";
import { DialogSurface } from "./dialog-surface";

export function ConfirmDialog({ open, title, description, confirmLabel, isPending, onConfirm, onClose, danger = false }) {
  const titleId = useId();
  const descriptionId = useId();
  if (!open) return null;

  return (
    <DialogSurface
      role="alertdialog"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      className="confirm-surface rounded-[18px] p-5 sm:p-6"
      onDismiss={isPending ? undefined : onClose}
    >
      <h2 id={titleId} className="section-title">{title}</h2>
      <p id={descriptionId} className="mt-2 text-sm leading-6 text-copy-muted">{description}</p>
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <Button variant="outline" onClick={onClose} disabled={isPending}>Скасувати</Button>
        <Button variant={danger ? "destructive" : "default"} onClick={onConfirm} disabled={isPending}>{isPending ? "Виконуємо…" : confirmLabel}</Button>
      </div>
    </DialogSurface>
  );
}
