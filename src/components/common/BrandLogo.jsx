import { cn } from "@/lib/utils";

export function BrandLogo({ compact = false, inverse = false, className }) {
  return (
    <div className={cn("flex items-center gap-2", className)} aria-label="Osten — адвокати бізнесу">
      <div className={cn("flex items-center font-extrabold tracking-[-0.06em]", compact ? "text-0" : "text-[25px]", inverse ? "text-white" : "text-ink") }>
        <span className={cn("relative mr-px size-[22px] overflow-hidden rounded-full border-[2.5px]", inverse ? "border-white" : "border-ink")}>
          <span className={cn("absolute inset-y-0 right-0 w-1/2", inverse ? "bg-white" : "bg-ink")} />
        </span>
        {!compact && "STEN"}
      </div>
      {!compact && (
        <span className={cn("text-[10px] font-semibold leading-[1.12]", inverse ? "text-white/70" : "text-ink")}>
          адвокати<br />бізнесу
        </span>
      )}
    </div>
  );
}
