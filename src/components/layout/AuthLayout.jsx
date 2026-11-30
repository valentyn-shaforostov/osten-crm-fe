import { BrandLoader } from "@/components/common/BrandLoader";
import { Suspense } from "react";
import { Outlet } from "react-router-dom";

export function AuthLayout() {
  return (
    <main className="relative grid auth-layout min-h-dvh place-items-center overflow-hidden bg-canvas px-4 py-10 sm:px-6">
      <div className="absolute -left-24 -top-24 size-80 rounded-full border border-ink/8" aria-hidden="true" />
      <div className="absolute -bottom-40 -right-32 size-[34rem] rounded-full border border-ink/8" aria-hidden="true" />
      <div className="relative w-full max-w-[440px]">
        <Suspense fallback={<div className="grid min-h-48 place-items-center"><BrandLoader label="Завантажуємо сторінку…" /></div>}><Outlet /></Suspense>
      </div>
    </main>
  );
}
