import { Outlet } from "react-router-dom";

export function AuthLayout() {
  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden bg-canvas px-4 py-10 sm:px-6">
      <div className="absolute -left-24 -top-24 size-80 rounded-full border border-ink/8" aria-hidden="true" />
      <div className="absolute -bottom-40 -right-32 size-[34rem] rounded-full border border-ink/8" aria-hidden="true" />
      <div className="relative w-full max-w-[440px]">
        <Outlet />
      </div>
    </main>
  );
}
