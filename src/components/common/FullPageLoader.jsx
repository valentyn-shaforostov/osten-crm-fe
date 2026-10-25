import { LoaderCircle } from "lucide-react";

export function FullPageLoader({ label = "Перевіряємо сесію…" }) {
  return (
    <div className="grid min-h-screen place-items-center bg-slate-50" role="status">
      <div className="flex items-center gap-3 text-sm font-medium text-slate-600">
        <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
        <span>{label}</span>
      </div>
    </div>
  );
}
