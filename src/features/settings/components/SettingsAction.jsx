import { Pencil, Power, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

const icons = { edit: Pencil, toggle: Power, delete: Trash2 };

export function SettingsAction({ action, label, onClick, disabled }) {
  const Icon = icons[action];
  return (
    <Button size="icon" variant="ghost" title={label} aria-label={label}
      className={action === "delete" ? "text-danger hover:bg-red-50 hover:text-danger" : undefined}
      onClick={onClick} disabled={disabled}>
      <Icon className="size-4" aria-hidden="true" />
    </Button>
  );
}
