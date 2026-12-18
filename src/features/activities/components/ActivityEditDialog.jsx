import { Modal } from "@/components/ui/modal";
import { ActivityForm } from "./ActivityForm";

export function ActivityEditDialog({ activity, pending, error, onClose, onSubmit }) {
  return <Modal open title="Редагування активності" dismissible={!pending} onClose={onClose}>
    <ActivityForm activity={activity} pending={pending} error={error} onClose={onClose} onSubmit={onSubmit} />
  </Modal>;
}
