import { BrandMark } from "@/components/common/BrandLogo";
import { cn } from "@/lib/utils";

export function BrandLoader({ label = "Завантажуємо…", className }) {
  return <div className={cn("flex flex-col items-center justify-center gap-3 py-12 text-center", className)} role="status" aria-live="polite"><BrandMark className="size-9 animate-spin [animation-duration:1.15s]" /><span className="text-sm font-semibold text-copy-muted">{label}</span></div>;
}
