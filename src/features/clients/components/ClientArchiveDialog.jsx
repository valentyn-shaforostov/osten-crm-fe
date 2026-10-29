import { ConfirmDialog } from "@/components/ui/confirm-dialog";

export function ClientArchiveDialog({ client, open, isPending, onConfirm, onClose }) {
  const archived = client?.is_archived || Boolean(client?.archived_at);
  return <ConfirmDialog open={open} title={archived ? "Відновити клієнта?" : "Архівувати клієнта?"} description={archived ? "Клієнт знову стане активним, а доступні дії визначатимуться вашими дозволами." : "Ви впевнені, що хочете архівувати цього клієнта? Дані клієнта та контактних осіб будуть збережені."} confirmLabel={archived ? "Відновити клієнта" : "Архівувати"} danger={!archived} isPending={isPending} onConfirm={onConfirm} onClose={onClose} />;
}
