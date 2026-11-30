import { useId } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DialogSurface } from "@/components/ui/dialog-surface";

export function NotificationPopover({ children, onClose, onReadAll, canReadAll, pending, error }) {
  const titleId = useId();
  return (
    <DialogSurface className="notification-dialog rounded-2xl" aria-labelledby={titleId} onDismiss={onClose}>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-outline p-4">
        <h2 id={titleId} className="section-title">Сповіщення</h2>
        <Button variant="ghost" size="icon" onClick={onClose} aria-label="Закрити сповіщення"><X className="size-4" /></Button>
        <Button className="h-auto whitespace-normal py-2 text-left text-xs" variant="ghost" size="sm" disabled={!canReadAll || pending} onClick={onReadAll}>Позначити всі як прочитані</Button>
      </header>
      {error && <p role="alert" className="px-4 py-2 text-sm text-danger">{error}</p>}
      <div className="min-h-0 overflow-y-auto overscroll-contain">{children}</div>
    </DialogSurface>
  );
}
