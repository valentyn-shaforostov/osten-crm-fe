import { cn } from "@/lib/utils";
import logoUrl from "@/assets/brand/osten-logo.svg";
import symbolUrl from "@/assets/brand/osten-symbol.svg";

export function BrandLogo({ compact = false, inverse = false, className }) {
  return (
    <div className={cn("flex items-center gap-2", className)} aria-label="Osten — адвокати бізнесу">
      <img
        src={compact ? symbolUrl : logoUrl}
        alt=""
        className={cn(compact ? "size-[25px]" : "h-[25px] w-auto", inverse && "brightness-0 invert")}
      />
      {!compact && (
        <span className={cn("text-[10px] font-semibold leading-[1.12]", inverse ? "text-white/70" : "text-ink")}>
          адвокати<br />бізнесу
        </span>
      )}
    </div>
  );
}

export function BrandMark({ inverse = false, className }) {
  return <img src={symbolUrl} alt="" aria-hidden="true" className={cn("inline-block shrink-0", inverse && "brightness-0 invert", className)} />;
}
