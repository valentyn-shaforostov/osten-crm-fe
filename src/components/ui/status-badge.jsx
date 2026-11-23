import { cn } from "@/lib/utils";
import { semanticStatusStyle, semanticPriorityStyle } from "@/lib/status";
export function StatusBadge({ status, children, className }) {
  return <span className={cn(semanticStatusStyle(status), className)}>{children || status || "—"}</span>;
}
export function PriorityBadge({ priority, children, className }) {
  return <span className={cn(semanticPriorityStyle(priority), className)}>{children || priority || "—"}</span>;
}
