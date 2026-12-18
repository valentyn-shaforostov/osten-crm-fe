import { useState } from "react";
import { Modal } from "@/components/ui/modal";
import { useCreateActivity } from "../hooks/useActivities";
import { ActivityForm } from "./ActivityForm";

export function ActivityCreateDialog({ open, onClose, onCreated }) {
  return <Modal open={open} title="Додати активність" onClose={onClose}>
    <CreateActivityForm onClose={onClose} onCreated={onCreated} />
  </Modal>;
}

function CreateActivityForm({ onClose, onCreated }) {
  const mutation = useCreateActivity();
  const [error, setError] = useState("");
  async function submit(payload) {
    setError("");
    try {
      await mutation.mutateAsync(payload);
      onClose();
      onCreated?.();
    } catch {
      setError("Не вдалося додати активність. Перевірте поля та доступ до пов’язаних карток.");
    }
  }
  return <ActivityForm onClose={onClose} onSubmit={submit} pending={mutation.isPending} error={error} />;
}
