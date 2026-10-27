import { cn } from "@/lib/utils";

export function Field({ label, error, children, className }) {
  return <label className={cn("block space-y-2 text-sm font-semibold text-ink", className)}><span>{label}</span>{children}{error && <span className="block text-xs font-medium text-danger">{error}</span>}</label>;
}
export function Select({ className = "", ...props }) {
  return <select className={`h-12 w-full rounded-xl border border-outline bg-surface px-4 text-sm outline-none focus:border-ink ${className}`} {...props} />;
}
export function Notice({ kind = "success", children }) {
  if (!children) return null;
  return <div role="status" className={`rounded-xl border px-4 py-3 text-sm ${kind === "error" ? "border-danger/30 bg-red-50 text-danger" : "border-lime-dark/30 bg-lime-soft text-ink"}`}>{children}</div>;
}
