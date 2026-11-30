import { fireEvent, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { DashboardPage } from "./DashboardPage";
import { renderWithQuery } from "@/test/test-utils";

vi.mock("@/features/auth/hooks/useAuth", () => ({ useAuth: () => ({ user: { role_name: "Юрист" } }) }));
vi.mock("@/features/dashboard/hooks/useDashboard", () => ({
  useDashboard: () => ({
    data: { widgets: [{ code: "weekly_calendar" }, { code: "financial_overview", allowed: false }] },
    refetch() {},
  }),
  useDashboardWidget: () => ({
    isSuccess: true,
    data: { days: [{ date: "2026-11-30", entries: [{ id: "meeting", title: "Робоча зустріч", starts_at: "2026-11-30T11:00:00Z" }] }] },
  }),
}));
vi.mock("@/features/dashboard/components/DashboardSettingsDialog", () => ({
  DashboardSettingsDialog: ({ open }) => open && <div role="dialog" aria-label="Налаштування віджетів" />,
}));

it("offers working dashboard sections, calendar links and widget settings", () => {
  renderWithQuery(<MemoryRouter><DashboardPage /></MemoryRouter>);
  expect(screen.getByRole("button", { name: "Юрист" })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("link", { name: /Робоча зустріч/ })).toHaveAttribute("href", "/events/meeting");
  expect(screen.queryByRole("button", { name: "Фінанси" })).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "Компанія" }));
  expect(screen.getByRole("heading", { name: "Загальний огляд компанії" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Налаштувати головну" }));
  expect(screen.getByRole("dialog", { name: "Налаштування віджетів" })).toBeInTheDocument();
});
