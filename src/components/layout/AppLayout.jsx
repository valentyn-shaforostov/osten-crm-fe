import { financeTabs } from "@/features/finances/utils/finance";
import { WalletCards } from "lucide-react";
import { allowedTabs } from "@/features/reports/utils/reportFilters";
import {
  ChartNoAxesCombined,
  BriefcaseBusiness,
  CalendarClock,
  CalendarDays,
  CheckSquare2,
  ChevronLeft,
  Clock3,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  ReceiptText,
  Settings,
  ShieldCheck,
  Users,
  KeyRound,
  UserRoundSearch,
} from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { BrandLogo } from "@/components/common/BrandLogo";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { cn } from "@/lib/utils";
import watermarkUrl from "@/assets/osten-watermark.png";
import { GlobalActiveTimers } from "@/features/tasks/components/GlobalActiveTimers";
import { NotificationBell } from "@/features/notifications/components/NotificationBell";

function userName(user) {
  return (
    [user?.first_name, user?.last_name].filter(Boolean).join(" ") ||
    user?.email ||
    "Користувач"
  );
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
  const location = useLocation();
  const { user, logout, isLoggingOut, hasPermission } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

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
    <div
      className={cn(
        "min-h-screen bg-canvas lg:grid",
        collapsed ? "lg:grid-cols-[76px_1fr]" : "lg:grid-cols-[248px_1fr]",
      )}
    >
      {mobileOpen && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-ink/30 lg:hidden"
          aria-label="Закрити меню"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-62 flex-col border-r border-outline bg-surface px-3.5 py-4.5 transition-transform lg:sticky lg:top-0 lg:h-screen lg:w-auto lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <BrandLogo
          compact={collapsed}
          className={cn("px-2 pb-5.5 pt-1", collapsed && "justify-center px-0")}
        />

        <nav aria-label="Основна навігація">
          <NavLink
            to="/"
            end
            onClick={() => setMobileOpen(false)}
            title={collapsed ? "Головна" : undefined}
            className={({ isActive }) =>
              cn(
                "flex min-h-10 items-center gap-3 rounded-xl px-3 text-[13px] font-semibold transition",
                isActive
                  ? "bg-ink text-white"
                  : "text-copy-muted hover:bg-canvas-soft hover:text-ink",
                collapsed && "justify-center px-0",
              )
            }
          >
            <LayoutDashboard
              className="size-4.5 shrink-0 text-lime"
              strokeWidth={1.8}
            />
            {!collapsed && <span>Головна</span>}
          </NavLink>
          {hasPermission("users.view") && (
            <NavItem
              to="/users"
              label="Співробітники"
              collapsed={collapsed}
              onClick={() => setMobileOpen(false)}
              icon={Users}
            />
          )}
          {hasPermission("clients.view") && (
            <NavItem
              to="/clients"
              label="Клієнти"
              collapsed={collapsed}
              onClick={() => setMobileOpen(false)}
              icon={BriefcaseBusiness}
            />
          )}
          {hasPermission("leads.view") && (
            <NavItem
              to="/leads"
              label="Потенційні клієнти"
              collapsed={collapsed}
              onClick={() => setMobileOpen(false)}
              icon={UserRoundSearch}
            />
          )}
          {hasPermission("projects.view") && (
            <NavItem
              to="/projects"
              label="Проєкти"
              collapsed={collapsed}
              onClick={() => setMobileOpen(false)}
              icon={FolderKanban}
            />
          )}
          {(hasPermission("tasks.view") || hasPermission("tasks.view_all")) && (
            <NavItem
              to="/tasks"
              label="Завдання"
              collapsed={collapsed}
              onClick={() => setMobileOpen(false)}
              icon={CheckSquare2}
            />
          )}
          {(hasPermission("events.view") ||
            hasPermission("events.view_all")) && (
            <NavItem
              to="/events"
              label="Події"
              collapsed={collapsed}
              onClick={() => setMobileOpen(false)}
              icon={CalendarClock}
            />
          )}
          {(hasPermission("tasks.view") ||
            hasPermission("tasks.view_all") ||
            hasPermission("events.view") ||
            hasPermission("events.view_all")) && (
            <NavItem
              to="/calendar"
              label="Календар"
              collapsed={collapsed}
              onClick={() => setMobileOpen(false)}
              icon={CalendarDays}
            />
          )}
          {hasPermission("tasks.track_time") && (
            <NavItem
              to="/activities"
              label="Активності"
              collapsed={collapsed}
              onClick={() => setMobileOpen(false)}
              icon={Clock3}
            />
          )}
          {hasPermission("projects.view") &&
            hasPermission("invoices.manage") && (
              <NavItem
                to="/invoices"
                label="Рахунки"
                collapsed={collapsed}
                onClick={() => setMobileOpen(false)}
                icon={ReceiptText}
              />
            )}
          {financeTabs(hasPermission).length > 0 && (
            <NavItem
              to="/finances"
              label="Фінанси"
              collapsed={collapsed}
              onClick={() => setMobileOpen(false)}
              icon={WalletCards}
            />
          )}
          {allowedTabs(hasPermission).length > 0 && (
            <NavItem
              to="/reports"
              label="Звіти"
              collapsed={collapsed}
              onClick={() => setMobileOpen(false)}
              icon={ChartNoAxesCombined}
            />
          )}
          {hasPermission("roles.manage") && (
            <NavItem
              to="/settings/roles"
              label="Ролі та права"
              collapsed={collapsed}
              onClick={() => setMobileOpen(false)}
              icon={KeyRound}
            />
          )}
          {(hasPermission("invoices.manage") ||
            hasPermission("events.manage_catalogs")) && (
            <NavItem
              to={
                hasPermission("invoices.manage")
                  ? "/settings/invoices"
                  : "/settings/events/types"
              }
              label="Налаштування"
              collapsed={collapsed}
              onClick={() => setMobileOpen(false)}
              icon={Settings}
            />
          )}
        </nav>

        <div className="mt-auto space-y-1 border-t border-outline pt-3">
          <div
            className={cn(
              "flex items-center gap-2.5 rounded-xl px-2 py-2",
              collapsed && "justify-center px-0",
            )}
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-ink text-[11px] font-extrabold text-lime">
              {initials(user)}
            </span>
            {!collapsed && (
              <div className="min-w-0">
                <b className="block truncate text-xs">{userName(user)}</b>
                <small className="block truncate text-[10px] text-copy-faint">
                  {user?.email}
                </small>
              </div>
            )}
          </div>

          <NavLink
            to="/settings/security"
            onClick={() => setMobileOpen(false)}
            title={collapsed ? "Безпека" : undefined}
            className={({ isActive }) =>
              cn(
                "flex min-h-9 items-center gap-2.5 rounded-xl px-3 text-xs font-semibold transition",
                isActive
                  ? "bg-ink text-white"
                  : "text-copy-muted hover:bg-canvas-soft hover:text-ink",
                collapsed && "justify-center px-0",
              )
            }
          >
            <ShieldCheck
              className={cn(
                "size-4.25 shrink-0",
                !collapsed && "text-[#5f7f35]",
              )}
            />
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
            <LogOut className="size-4.25" />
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
            <ChevronLeft
              className={cn(
                "size-4.25 transition-transform",
                collapsed && "rotate-180",
              )}
            />
            {!collapsed && <span>Сховати меню</span>}
          </button>
        </div>
      </aside>

      <div className="relative isolate min-w-0">
        <div
          className="pointer-events-none absolute inset-0 z-0"
          aria-hidden="true"
        >
          <div className="sticky top-0 h-screen overflow-hidden">
            <img
              src={watermarkUrl}
              alt=""
              className="absolute left-1/2 top-1/2 w-[min(1100px,180vw)] max-w-none -translate-x-1/2 -translate-y-1/2 select-none opacity-[0.035] mix-blend-multiply"
            />
          </div>
        </div>
        <GlobalActiveTimers enabled={hasPermission("tasks.track_time")} />
        <header className="relative z-20 flex min-h-12 items-center justify-between px-4 pt-2 sm:px-6 lg:px-[clamp(2rem,3vw,4rem)] 2xl:px-[clamp(3rem,4vw,6rem)]">
          <button
            type="button"
            className="grid size-10 place-items-center rounded-xl border border-outline bg-surface lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Відкрити меню"
          >
            <Menu className="size-5" />
          </button>
          <div className="ml-auto">
            {user?.id && !isLoggingOut && (
              <NotificationBell key={user.id} userId={user.id} />
            )}
          </div>
        </header>
        <main className="relative z-10 min-h-screen w-full max-w-none px-4 pb-7 pt-3 sm:px-6 lg:px-[clamp(2rem,3vw,4rem)] lg:pb-9 lg:pt-4 2xl:px-[clamp(3rem,4vw,6rem)]">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function NavItem({ to, label, collapsed, onClick, icon: Icon }) {
  return (
    <NavLink
      to={to}
      onClick={onClick}
      title={collapsed ? label : undefined}
      className={({ isActive }) =>
        cn(
          "mt-1 flex min-h-10 items-center gap-3 rounded-xl px-3 text-[13px] font-semibold transition",
          isActive
            ? "bg-ink text-white"
            : "text-copy-muted hover:bg-canvas-soft hover:text-ink",
          collapsed && "justify-center px-0",
        )
      }
    >
      <Icon className="size-4.5 shrink-0 text-lime-dark" strokeWidth={1.8} />
      {!collapsed && <span>{label}</span>}
    </NavLink>
  );
}
