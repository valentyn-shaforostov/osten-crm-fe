import { canViewActivities } from "@/features/activities/utils/activity";
import { BrandLoader } from "@/components/common/BrandLoader";
import { allowedSettingsSections } from "@/features/settings/components/settingsSections";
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
  UserRoundSearch,
  X,
} from "lucide-react";
import { lazy, Suspense, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { DialogSurface } from "@/components/ui/dialog-surface";
import { useCompactLayout } from "@/components/hooks/use-compact-layout";
import { BrandLogo } from "@/components/common/BrandLogo";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { cn } from "@/lib/utils";
import watermarkUrl from "@/assets/osten-watermark.webp";
import mobileWatermarkUrl from "@/assets/osten-watermark-mobile.webp";
import { NotificationBell } from "@/features/notifications/components/NotificationBell";

const GlobalActiveTimers = lazy(() => import("@/features/tasks/components/GlobalActiveTimers").then(
  (module) => ({ default: module.GlobalActiveTimers }),
));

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
  const { user, logout, logoutError, isLoggingOut, hasPermission } = useAuth();
  const [desktopCollapsed, setCollapsed] = useState(false);
  const compact = useCompactLayout();
  const [drawerLocation, setDrawerLocation] = useState(null);
  const drawerId = useId();
  const collapsed = !compact && desktopCollapsed;
  const mobileOpen = compact && drawerLocation === location;
  const closeMenu = () => setDrawerLocation(null);
  const settingsSections = allowedSettingsSections(hasPermission);
  const availableFinanceTabs = financeTabs(hasPermission);
  const reportTabs = allowedTabs(hasPermission);

  const shellRef = useRef(null);

  useLayoutEffect(() => {
    const shell = shellRef.current;
    const viewport = window.visualViewport;
    if (!compact || !viewport) return;

    function syncVisibleWidth() {
      const layoutWidth = document.documentElement.clientWidth;
      // Reflow within the supported mobile widths while preserving browser zoom.
      if (viewport.scale > 1 && viewport.width >= 320 && viewport.width < layoutWidth - 0.5) {
        const offset = Math.max(0, Math.min(viewport.offsetLeft, layoutWidth - viewport.width));
        shell.style.setProperty("--shell-visible-width", `${viewport.width}px`);
        shell.style.setProperty("--shell-visible-left", `${offset}px`);
      } else {
        shell.style.removeProperty("--shell-visible-width");
        shell.style.removeProperty("--shell-visible-left");
      }
    }
    syncVisibleWidth();
    viewport.addEventListener("resize", syncVisibleWidth);
    viewport.addEventListener("scroll", syncVisibleWidth);
    return () => {
      viewport.removeEventListener("resize", syncVisibleWidth);
      viewport.removeEventListener("scroll", syncVisibleWidth);
      shell.style.removeProperty("--shell-visible-width");
      shell.style.removeProperty("--shell-visible-left");
    };
  }, [compact]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  async function handleLogout() {
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      if (error.status === 401) navigate("/login", { replace: true });
    }
  }

  const navigation = <>
        {compact && <button type="button" onClick={closeMenu} aria-label="Закрити меню" className="ml-auto grid size-11 shrink-0 place-items-center rounded-lg hover:bg-canvas-soft"><X className="size-5" /></button>}
        <BrandLogo
          compact={collapsed}
          className={cn("px-2 pb-5.5 pt-1", collapsed && "justify-center px-0")}
        />

        <nav aria-label="Основна навігація">
          <NavLink
            to="/"
            end
            onClick={closeMenu}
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
              onClick={closeMenu}
              icon={Users}
            />
          )}
          {hasPermission("clients.view") && (
            <NavItem
              to="/clients"
              label="Клієнти"
              collapsed={collapsed}
              onClick={closeMenu}
              icon={BriefcaseBusiness}
            />
          )}
          {hasPermission("leads.view") && (
            <NavItem
              to="/leads"
              label="Потенційні клієнти"
              collapsed={collapsed}
              onClick={closeMenu}
              icon={UserRoundSearch}
            />
          )}
          {hasPermission("projects.view") && (
            <NavItem
              to="/projects"
              label="Проєкти"
              collapsed={collapsed}
              onClick={closeMenu}
              icon={FolderKanban}
            />
          )}
          {(hasPermission("tasks.view") || hasPermission("tasks.view_all")) && (
            <NavItem
              to="/tasks"
              label="Завдання"
              collapsed={collapsed}
              onClick={closeMenu}
              icon={CheckSquare2}
            />
          )}
          {(hasPermission("events.view") ||
            hasPermission("events.view_all")) && (
            <NavItem
              to="/events"
              label="Події"
              collapsed={collapsed}
              onClick={closeMenu}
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
              onClick={closeMenu}
              icon={CalendarDays}
            />
          )}
          {canViewActivities(hasPermission) && (
            <NavItem
              to="/activities"
              label="Активності"
              collapsed={collapsed}
              onClick={closeMenu}
              icon={Clock3}
            />
          )}
          {hasPermission("projects.view") &&
            hasPermission("invoices.manage") && (
              <NavItem
                to="/invoices"
                label="Рахунки"
                collapsed={collapsed}
                onClick={closeMenu}
                icon={ReceiptText}
              />
            )}
          {availableFinanceTabs.length > 0 && (
            <NavItem
              to="/finances"
              label="Фінанси"
              collapsed={collapsed}
              onClick={closeMenu}
              icon={WalletCards}
            />
          )}
          {compact && location.pathname.startsWith("/finances") && (
            <NavChildren items={availableFinanceTabs.map(([key, label]) => ({ to: `/finances/${key}`, label }))} onClick={closeMenu} />
          )}
          {reportTabs.length > 0 && (
            <NavItem
              to="/reports"
              label="Звіти"
              collapsed={collapsed}
              onClick={closeMenu}
              icon={ChartNoAxesCombined}
            />
          )}
          {compact && location.pathname.startsWith("/reports") && (
            <NavChildren items={reportTabs.map(([key, label]) => ({ to: `/reports/${key}`, label }))} onClick={closeMenu} />
          )}
          {settingsSections.length > 0 && (
            <NavItem
              to="/settings"
              label="Налаштування"
              collapsed={collapsed}
              onClick={closeMenu}
              icon={Settings}
            />
          )}
          {compact && location.pathname.startsWith("/settings") && (
            <NavChildren items={settingsSections} onClick={closeMenu} />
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
            onClick={closeMenu}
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
          {logoutError && logoutError.status !== 401 && (
            <p role="alert" className="px-3 text-xs text-danger">Не вдалося завершити сеанс. Спробуйте ще раз.</p>
          )}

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
  </>;

  return (
    <div ref={shellRef} className={cn("app-shell min-h-dvh bg-canvas lg:grid", collapsed ? "lg:grid-cols-[76px_minmax(0,1fr)]" : "lg:grid-cols-[224px_minmax(0,1fr)]")}>
      {compact ? mobileOpen && (
        <DialogSurface id={drawerId} aria-label="Меню CRM" className="mobile-drawer" onDismiss={closeMenu}>
          <div className="flex min-h-full flex-col">{navigation}</div>
        </DialogSurface>
      ) : (
        <aside className="hidden overflow-y-auto border-r border-outline bg-surface px-3.5 py-4.5 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
          {navigation}
        </aside>
      )}


      <div className="app-content relative isolate min-w-0">
        <div
          className="pointer-events-none absolute inset-0 z-0"
          aria-hidden="true"
        >
          <div className="sticky top-0 h-screen">
            <picture>
              <source media="(max-width: 599px)" srcSet={mobileWatermarkUrl} />
              <img
                src={watermarkUrl}
                alt=""
                decoding="async"
                fetchPriority="low"
                width={1440}
                height={1440}
                className="absolute left-1/2 top-1/2 h-auto w-full max-w-275 -translate-x-1/2 -translate-y-1/2 select-none opacity-[0.035] mix-blend-multiply"
              />
            </picture>
          </div>
        </div>
        {hasPermission("tasks.track_time") && (
          <Suspense fallback={null}><GlobalActiveTimers enabled /></Suspense>
        )}
        <header className="app-header relative z-20 flex min-h-12 items-center justify-between px-4 pt-2 sm:px-6 lg:px-6 2xl:px-8">
          <button
            type="button"
            className="grid size-11 shrink-0 place-items-center rounded-xl border border-outline bg-surface lg:hidden"
            onClick={(event) => {
              event.currentTarget.focus({ preventScroll: true });
              setDrawerLocation(location);
            }}
            aria-haspopup="dialog"
            aria-expanded={mobileOpen}
            aria-controls={mobileOpen ? drawerId : undefined}
            aria-label="Відкрити меню"
          >
            <Menu className="size-5" />
          </button>
          <div className="ml-auto flex shrink-0 items-center gap-1">
            {user?.id && !isLoggingOut && (
              <NotificationBell key={user.id} userId={user.id} />
            )}
            <Link to="/settings/security" aria-label="Профіль і безпека" className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-xs font-bold text-lime lg:hidden">{initials(user)}</Link>
          </div>
        </header>
        <main className="workspace relative z-10 min-h-dvh px-4 pb-7 pt-3 sm:px-6 lg:px-6 lg:pb-9 lg:pt-4 2xl:px-8">
          <Suspense fallback={<div className="grid min-h-48 place-items-center"><BrandLoader label="Завантажуємо сторінку…" /></div>}><Outlet /></Suspense>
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

function NavChildren({ items, onClick }) {
  if (!items.length) return null;
  return (
    <ul className="ml-6 border-l border-outline pl-2">
      {items.map(({ to, label }) => (
        <li key={to}>
          <NavLink to={to} onClick={onClick} className={({ isActive }) => cn(
            "flex items-center rounded-lg px-3 text-xs font-semibold",
            isActive ? "bg-lime-soft text-ink" : "text-copy-muted hover:bg-canvas-soft",
          )}>{label}</NavLink>
        </li>
      ))}
    </ul>
  );
}
