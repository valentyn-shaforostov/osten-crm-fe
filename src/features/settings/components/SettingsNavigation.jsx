import { Navigate, NavLink, Outlet } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { cn } from "@/lib/utils";

import { allowedSettingsSections } from "./settingsSections";

export function SettingsLayout({ index = false }) {
  const { hasPermission } = useAuth();
  const tabs = allowedSettingsSections(hasPermission);
  if (index) return <Navigate to={tabs[0]?.to || "/forbidden"} replace />;

  return (
    <section className="min-w-0 space-y-5">
      <h1 className="page-title">Налаштування</h1>
      <nav className="flex flex-wrap gap-1 border-b border-outline" aria-label="Розділи налаштувань">
        {tabs.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} className={({ isActive }) => cn(
            "inline-flex items-center gap-2 border-b-2 px-3 py-2 text-sm font-semibold",
            isActive ? "border-ink text-ink" : "border-transparent text-copy-muted hover:text-ink",
          )}>
            <Icon className="size-4" aria-hidden="true" />{label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </section>
  );
}
