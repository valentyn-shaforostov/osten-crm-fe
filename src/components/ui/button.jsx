import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "crm-button inline-flex items-center justify-center gap-2 rounded-lg whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 disabled:pointer-events-none disabled:opacity-60",
  {
    variants: {
      variant: {
        default: "bg-ink text-white shadow-sm hover:bg-ink-soft",
        secondary: "bg-canvas-soft text-ink hover:bg-outline",
        destructive: "bg-danger text-white hover:bg-danger/90",
        outline: "border border-outline bg-surface text-ink hover:bg-white",
        ghost: "text-copy-muted hover:bg-canvas-soft hover:text-ink",
      },
      size: { default: "h-9 px-4", sm: "h-8 px-3", icon: "size-9" },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export function Button({ className, variant, size, type = "button", ...props }) {
  return <button type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
