import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function PasswordField({ id, label, error, inputProps = {}, compact = false }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className={compact ? "space-y-1.5 text-sm" : "space-y-2"}>
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          type={visible ? "text" : "password"}
          autoComplete="new-password"
          className={compact ? "h-10 rounded-lg pr-10 text-xs" : "pr-12"}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          {...inputProps}
        />
        <button
          type="button"
          className={`absolute inset-y-0 right-0 grid place-items-center text-copy-faint hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ink/30 ${compact ? "w-10 rounded-r-lg" : "w-12 rounded-r-xl"}`}
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? `Приховати: ${label}` : `Показати: ${label}`}
        >
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
      {error && <p id={`${id}-error`} className={compact ? "text-xs text-danger" : "text-sm text-danger"}>{error.message}</p>}
    </div>
  );
}
