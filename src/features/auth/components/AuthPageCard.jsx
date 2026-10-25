import { BrandLogo } from "@/components/common/BrandLogo";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

export function AuthPageCard({ eyebrow, title, description, children }) {
  return (
    <Card className="overflow-hidden shadow-[0_24px_70px_rgba(16,35,43,0.10)]">
      <div className="h-2 bg-lime" />
      <CardHeader className="px-6 pb-5 pt-7 sm:px-9 sm:pt-9">
        <BrandLogo className="mb-7" />
        <div className="mb-2 flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-copy-muted">
          <span className="h-px w-6 bg-lime-dark" />{eyebrow}
        </div>
        <h1 className="text-[28px] font-bold leading-tight tracking-[-0.035em] text-ink">{title}</h1>
        {description && <p className="mt-1 text-sm leading-6 text-copy-muted">{description}</p>}
      </CardHeader>
      <CardContent className="px-6 pb-8 sm:px-9 sm:pb-9">{children}</CardContent>
    </Card>
  );
}
