import { Button } from "@/components/ui/button";

export function ConfirmDialog({ open, title, description, confirmLabel, isPending, onConfirm, onClose, danger = false }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 px-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !isPending) onClose(); }}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-description" className="w-full max-w-md rounded-[18px] border border-outline bg-surface p-6 shadow-2xl">
        <h2 id="confirm-title" className="text-lg font-bold text-ink">{title}</h2>
        <p id="confirm-description" className="mt-2 text-sm leading-6 text-copy-muted">{description}</p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="outline" onClick={onClose} disabled={isPending}>Скасувати</Button>
          <Button className={danger ? "bg-danger hover:bg-danger/90" : ""} onClick={onConfirm} disabled={isPending}>{isPending ? "Виконуємо…" : confirmLabel}</Button>
        </div>
      </div>
    </div>
  );
}
