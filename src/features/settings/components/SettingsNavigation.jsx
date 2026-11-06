import { CalendarClock, ReceiptText } from "lucide-react";
import { NavLink } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { cn } from "@/lib/utils";

export function SettingsHeader() {
  const { hasPermission } = useAuth();
  const tabs = [
    hasPermission("invoices.manage") && { to: "/settings/invoices", label: "Рахунки та акти", icon: ReceiptText },
    hasPermission("events.manage_catalogs") && { to: "/settings/events/types", label: "Події", icon: CalendarClock },
  ].filter(Boolean);

  return <><header><div className="flex items-center gap-2 text-[9px] font-extrabold uppercase tracking-[0.14em] text-copy-muted"><span className="h-px w-5 bg-lime-dark" />Налаштування CRM</div><h1 className="mt-1.5 text-3xl font-extrabold">Налаштування</h1></header><nav className="flex gap-1 overflow-x-auto border-b border-outline" aria-label="Розділи налаштувань">{tabs.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} className={({ isActive }) => cn("inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold", isActive ? "border-ink text-ink" : "border-transparent text-copy-muted hover:text-ink")}><Icon className="size-4" />{label}</NavLink>)}</nav></>;
}
