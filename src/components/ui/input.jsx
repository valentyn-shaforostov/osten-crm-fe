import { cn } from "@/lib/utils";

export function Input({ className, step, type, ...props }) {
  return (
    <input
      className={cn(
        "flex h-9 min-w-0 w-full rounded-lg border border-outline bg-surface px-3 py-2 text-sm text-ink outline-none transition placeholder:text-copy-faint focus:border-ink focus:ring-2 focus:ring-ink/8 disabled:cursor-not-allowed disabled:opacity-60",
        className,
      )}
      type={type}
      step={type === "time" || type === "datetime-local" ? (step ?? 300) : step}
      {...props}
    />
  );
}
