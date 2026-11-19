import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
const { auth } = vi.hoisted(() => ({ auth: { permissions: [] } }));
vi.mock("@/features/auth/hooks/useAuth", () => ({
  useAuth: () => ({
    user: {
      id: "test",
      permissions: auth.permissions,
      role: { code: "owner" },
    },
    hasPermission: (code) => auth.permissions.includes(code),
  }),
}));
vi.mock("@/features/notifications/components/NotificationBell", () => ({
  NotificationBell: () => null,
}));
vi.mock("@/features/tasks/components/GlobalActiveTimers", () => ({
  GlobalActiveTimers: () => null,
}));
it.each([
  [[], false],
  [["reports.time.view_own"], true],
  [["reports.finances.view"], true],
  [["reports.export_internal"], false],
  [["reports.leads.view"], false],
  [["reports.leads.view", "leads.view"], true],
])(
  "shows Reports in the existing Sidebar only for authorized permissions %j",
  (permissions, visible) => {
    auth.permissions = permissions;
    vi.spyOn(window, "scrollTo").mockImplementation(() => {});
    render(
      <MemoryRouter initialEntries={["/reports"]}>
        <AppLayout />
      </MemoryRouter>,
    );
    expect(Boolean(screen.queryByRole("link", { name: "Звіти" }))).toBe(
      visible,
    );
    vi.restoreAllMocks();
  },
);
