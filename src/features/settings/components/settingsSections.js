import { BriefcaseBusiness, CalendarClock, FileUp, List, KeyRound, ReceiptText, UserRoundSearch, WalletCards } from "lucide-react";

import { canViewActivities } from "@/features/activities/utils/activity";
import { canAccessActivityImports } from "@/features/imports/activityModel";
import { canAccessWorkImports, canAccessClientImports, canAccessProjectImports } from "@/features/imports/model";

const sections = [
  { to: "/settings/leads", label: "Потенційні клієнти", icon: UserRoundSearch, permissions: ["leads.view", "leads.manage_catalogs"] },
  { to: "/settings/projects", label: "Проєкти", icon: BriefcaseBusiness, permissions: ["projects.view", "projects.manage_catalogs"] },
  { to: "/settings/events/types", label: "Події", icon: CalendarClock, permissions: ["events.manage_catalogs"] },
  { to: "/settings/expense-categories", label: "Категорії витрат", icon: WalletCards, permissions: ["expense_categories.view", "expense_categories.manage"] },
  { to: "/settings/invoices", label: "Рахунки та акти", icon: ReceiptText, permissions: ["invoices.manage"] },
  { to: "/settings/activity-types", label: "Види діяльності", icon: List, allowed: (hasPermission) => canViewActivities(hasPermission) || hasPermission("time_entries.create") },
  { to: "/settings/imports", label: "Імпорт даних", icon: FileUp, allowed: (hasPermission) => canAccessProjectImports(hasPermission) || canAccessClientImports(hasPermission) || canAccessWorkImports(hasPermission) || canAccessActivityImports(hasPermission) },
  { to: "/settings/roles", label: "Ролі та права", icon: KeyRound, permissions: ["roles.manage"] },
];

export function allowedSettingsSections(hasPermission) {
  return sections.filter(({ permissions, allowed }) => allowed ? allowed(hasPermission) : permissions.every(hasPermission));
}
