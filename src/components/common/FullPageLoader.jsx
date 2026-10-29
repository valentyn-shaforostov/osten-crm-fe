import { BrandLoader } from "@/components/common/BrandLoader";

export function FullPageLoader({ label = "Перевіряємо сесію…" }) {
  return (
    <div className="grid min-h-screen place-items-center bg-canvas">
      <BrandLoader label={label} />
    </div>
  );
}
