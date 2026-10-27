import { ChevronLeft, LayoutDashboard, LogOut, Menu, ShieldCheck, Users, KeyRound } from "lucide-react";
import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { BrandLogo } from "@/components/common/BrandLogo";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { cn } from "@/lib/utils";

function userName(user) {
  return [user?.first_name, user?.last_name].filter(Boolean).join(" ") || user?.email || "Користувач";
}

function initials(user) {
  const parts = [user?.first_name, user?.last_name].filter(Boolean);
  return (parts.length ? parts : [user?.email || "O"])
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function AppLayout() {
  const navigate = useNavigate();
  const { user, logout, isLoggingOut, hasPermission } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    try {
      await logout();
    } catch {
      // Local auth state is cleared even if the server session has expired.
    } finally {
      navigate("/login", { replace: true });
    }
  }

  return (
    <div className={cn("min-h-screen bg-canvas lg:grid", collapsed ? "lg:grid-cols-[76px_1fr]" : "lg:grid-cols-[248px_1fr]")}>
      {mobileOpen && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-ink/30 lg:hidden"
          aria-label="Закрити меню"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside className={cn(
        "fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col border-r border-outline bg-surface px-3.5 py-[18px] transition-transform lg:sticky lg:top-0 lg:h-screen lg:w-auto lg:translate-x-0",
        mobileOpen ? "translate-x-0" : "-translate-x-full",
      )}>
        <BrandLogo compact={collapsed} className={cn("px-2 pb-[22px] pt-1", collapsed && "justify-center px-0")} />

        <nav aria-label="Основна навігація">
          <NavLink
            to="/"
            end
            onClick={() => setMobileOpen(false)}
            title={collapsed ? "Головна" : undefined}
            className={({ isActive }) => cn(
              "flex min-h-10 items-center gap-3 rounded-xl px-3 text-[13px] font-semibold transition",
              isActive ? "bg-ink text-white" : "text-copy-muted hover:bg-canvas-soft hover:text-ink",
              collapsed && "justify-center px-0",
            )}
          >
            <LayoutDashboard className="size-[18px] shrink-0 text-lime" strokeWidth={1.8} />
            {!collapsed && <span>Головна</span>}
          </NavLink>
          {hasPermission("users.view") && <NavItem to="/users" label="Співробітники" collapsed={collapsed} onClick={() => setMobileOpen(false)} icon={Users} />}
          {hasPermission("roles.manage") && <NavItem to="/settings/roles" label="Ролі та права" collapsed={collapsed} onClick={() => setMobileOpen(false)} icon={KeyRound} />}
        </nav>

        <div className="mt-auto space-y-1 border-t border-outline pt-3">
          <div className={cn("flex items-center gap-2.5 rounded-xl px-2 py-2", collapsed && "justify-center px-0")}>
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-ink text-[11px] font-extrabold text-lime">
              {initials(user)}
            </span>
            {!collapsed && (
              <div className="min-w-0">
                <b className="block truncate text-xs">{userName(user)}</b>
                <small className="block truncate text-[10px] text-copy-faint">{user?.email}</small>
              </div>
            )}
          </div>

          <NavLink
            to="/settings/security"
            onClick={() => setMobileOpen(false)}
            title={collapsed ? "Безпека" : undefined}
            className={({ isActive }) => cn(
              "flex min-h-9 items-center gap-2.5 rounded-xl px-3 text-xs font-semibold transition",
              isActive ? "bg-ink text-white" : "text-copy-muted hover:bg-canvas-soft hover:text-ink",
              collapsed && "justify-center px-0",
            )}
          >
            <ShieldCheck className={cn("size-[17px] shrink-0", !collapsed && "text-[#5f7f35]")} />
            {!collapsed && <span>Безпека</span>}
          </NavLink>

          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            title={collapsed ? "Вийти" : undefined}
            className={cn(
              "flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-copy-muted hover:bg-canvas-soft hover:text-ink disabled:opacity-60",
              collapsed && "justify-center px-0",
            )}
          >
            <LogOut className="size-[17px]" />
            {!collapsed && <span>{isLoggingOut ? "Виходимо…" : "Вийти"}</span>}
          </button>

          <button
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            className={cn(
              "hidden w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-copy-muted hover:bg-canvas-soft hover:text-ink lg:flex",
              collapsed && "justify-center px-0",
            )}
          >
            <ChevronLeft className={cn("size-[17px] transition-transform", collapsed && "rotate-180")} />
            {!collapsed && <span>Сховати меню</span>}
          </button>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="flex min-h-[66px] items-center border-b border-outline bg-canvas px-3 sm:px-5 lg:hidden">
          <button
            type="button"
            className="grid size-10 place-items-center rounded-xl border border-outline bg-surface"
            onClick={() => setMobileOpen(true)}
            aria-label="Відкрити меню"
          >
            <Menu className="size-5" />
          </button>
        </header>
        <main className="mx-auto w-full max-w-[1500px] px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function NavItem({ to, label, collapsed, onClick, icon: Icon }) {
  return <NavLink to={to} onClick={onClick} title={collapsed ? label : undefined} className={({ isActive }) => cn("mt-1 flex min-h-10 items-center gap-3 rounded-xl px-3 text-[13px] font-semibold transition", isActive ? "bg-ink text-white" : "text-copy-muted hover:bg-canvas-soft hover:text-ink", collapsed && "justify-center px-0")}><Icon className="size-[18px] shrink-0 text-lime-dark" strokeWidth={1.8} />{!collapsed && <span>{label}</span>}</NavLink>;
}
