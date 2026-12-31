import { fireEvent, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { http, HttpResponse } from "msw";
import { beforeEach, expect, it, vi } from "vitest";
import { renderWithQuery } from "@/test/test-utils";
import { server } from "@/test/server";
import { presetRange } from "@/features/reports/utils/reportFilters";
import { ActivitiesPage } from "./ActivitiesPage";

const state = vi.hoisted(() => ({ permissions: [] }));
vi.mock("@/features/auth/hooks/useAuth", () => ({ useAuth: () => ({
  user: { id: "u1", permissions: state.permissions }, isAuthenticated: true,
  hasPermission: permission => state.permissions.includes(permission),
}) }));
vi.mock("@/features/activities/components/ActivityCreateDialog", () => ({ ActivityCreateDialog: () => null }));
const companyRequests = [];
const ownRequests = [];
const entry = index => ({
  time_entry_id: `entry-${index}`, activity: { id: `entry-${index}` }, work_date: "2026-12-31",
  user: { id: "u2", name: `Колега ${index}` }, project: { id: "p1", name: "Проєкт" },
  task: null, client: null, description: `Робота ${index}`, started_at: "2026-12-31T08:00:00Z",
  ended_at: "2026-12-31T09:00:00Z", duration_seconds: 3600, duration_hours: "1.00",
});
beforeEach(() => {
  state.permissions = ["time_entries.view_own", "time_entries.view_all", "reports.time.view_all"];
  companyRequests.length = 0; ownRequests.length = 0;
  server.use(
    http.get("*/api/v1/activities/me", ({ request }) => {
      ownRequests.push(new URL(request.url).searchParams);
      return HttpResponse.json({ items: [{ id: "mine", activity_date: "2026-12-31", user: { first_name: "Я" }, description: "Моя робота", duration_seconds: 60 }], total: 1 });
    }),
    http.get("*/api/v1/activities/me/summary", () => HttpResponse.json({ total_duration_seconds: 60 })),
    http.get("*/api/v1/reports/time/entries", ({ request }) => {
      const params = new URL(request.url).searchParams;
      companyRequests.push(params);
      const page = Number(params.get("page")), size = Number(params.get("page_size"));
      return HttpResponse.json({ items: Array.from({ length: 41 }, (_, index) => entry(index + 1)).slice((page - 1) * size, page * size), total: 41, page, page_size: size, totals: { total_seconds: 147600, total_hours: "41.00" } });
    }),
  );
});
const renderPage = () => renderWithQuery(<MemoryRouter><ActivitiesPage /></MemoryRouter>);

it("opens personal activities and only requests company entries after selecting Усі", async () => {
  renderPage();
  expect(await screen.findByText("Моя робота")).toBeInTheDocument();
  expect(screen.getByRole("tab", { name: "Мої", exact: true })).toHaveAttribute("aria-selected", "true");
  expect(companyRequests).toHaveLength(0);
  expect(ownRequests.at(-1).get("sort_by")).toBe("activity_date");
  fireEvent.click(screen.getByRole("tab", { name: "Усі", exact: true }));
  expect(await screen.findByText("Колега 1")).toBeInTheDocument();
  expect(screen.queryByText("Моя робота")).toBeNull();
  expect(screen.getAllByRole("link", { name: "2026-12-31", exact: true })[0]).toHaveAttribute("href", "/activities/entry-1");
  const params = companyRequests.at(-1);
  expect(Object.fromEntries(params)).toMatchObject({ ...presetRange("today"), page: "1", sort_by: "date", sort_order: "desc" });
  expect(params.has("user_id")).toBe(false);
  expect(params.has("period")).toBe(false);
  expect(screen.queryByRole("tab", { name: "За весь час" })).toBeNull();
  expect(screen.getByText("41 год")).toBeInTheDocument();
});

it.each([
  ["time_entries.view_own"], ["time_entries.view_all"], ["reports.time.view_all", "time_entries.view_own"],
])("does not request or show company data without both required permission groups: %j", async permissions => {
  state.permissions = permissions;
  renderPage();
  await screen.findByText("Моя робота");
  expect(screen.queryByRole("tab", { name: "Усі", exact: true })).toBeNull();
  expect(companyRequests).toHaveLength(0);
});

it("also allows company entries with manage_all plus reports.time.view_all", async () => {
  state.permissions = ["time_entries.manage_all", "reports.time.view_all"];
  renderPage();
  fireEvent.click(screen.getByRole("tab", { name: "Усі", exact: true }));
  expect(await screen.findByText("Колега 1")).toBeInTheDocument();
});

it("resets pagination on scope, period and sorting changes", async () => {
  renderPage();
  fireEvent.click(screen.getByRole("tab", { name: "Усі", exact: true }));
  await screen.findByText("Колега 1");
  fireEvent.click(screen.getByRole("button", { name: "Далі" }));
  await screen.findByText("Колега 21");
  fireEvent.change(screen.getByLabelText("Сортування за датою"), { target: { value: "asc" } });
  await waitFor(() => expect(Object.fromEntries(companyRequests.at(-1))).toMatchObject({ page: "1", sort_order: "asc" }));
  fireEvent.click(screen.getByRole("tab", { name: "Цей місяць" }));
  await waitFor(() => expect(Object.fromEntries(companyRequests.at(-1))).toMatchObject(presetRange("month")));
  fireEvent.click(screen.getByRole("tab", { name: "Мої", exact: true }));
  await screen.findByText("Моя робота");
  expect(ownRequests.at(-1).get("page")).toBe("1");
  expect(ownRequests.at(-1).get("sort_order")).toBe("desc");
  expect(ownRequests.at(-1).get("sort_by")).toBe("activity_date");
  expect(screen.getByLabelText("Сортування за датою")).toHaveValue("desc");
});

it("does not turn the personal all-time filter into an implicit current-month company request", async () => {
  renderPage();
  fireEvent.click(screen.getByRole("tab", { name: "За весь час" }));
  fireEvent.click(screen.getByRole("tab", { name: "Усі", exact: true }));
  await screen.findByText("Колега 1");
  expect(screen.getByRole("tab", { name: "Цей місяць" })).toHaveAttribute("aria-selected", "true");
  expect(Object.fromEntries(companyRequests.at(-1))).toMatchObject(presetRange("month"));
});

it("waits for valid custom report dates and submits the selected period", async () => {
  renderPage();
  fireEvent.click(screen.getByRole("tab", { name: "Усі", exact: true }));
  await screen.findByText("Колега 1");
  fireEvent.click(screen.getByRole("tab", { name: "Пошук", exact: true }));
  const count = companyRequests.length;
  fireEvent.change(screen.getByLabelText("Від"), { target: { value: "2026-12-01" } });
  fireEvent.change(screen.getByLabelText("До"), { target: { value: "2026-12-15" } });
  fireEvent.click(screen.getByRole("button", { name: "Знайти" }));
  await waitFor(() => expect(companyRequests.length).toBeGreaterThan(count));
  expect(Object.fromEntries(companyRequests.at(-1))).toMatchObject({ date_from: "2026-12-01", date_to: "2026-12-15" });
});

it("exports the company scope through Reports API without a user filter", async () => {
  const createURL = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:company-export");
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  try {
    renderPage();
    fireEvent.click(screen.getByRole("tab", { name: "Усі", exact: true }));
    await screen.findByText("Колега 1");
    const personalCount = ownRequests.length;
    fireEvent.click(screen.getByRole("button", { name: "Експорт", exact: true }));
    fireEvent.click(screen.getByRole("button", { name: "Завантажити", exact: true }));
    await waitFor(() => expect(createURL).toHaveBeenCalledOnce());
    expect(companyRequests.at(-1).get("page_size")).toBe("100");
    expect(companyRequests.at(-1).get("sort_by")).toBe("date");
    expect(companyRequests.at(-1).get("page")).toBe("1");
    expect(companyRequests.at(-1).has("user_id")).toBe(false);
    expect(ownRequests).toHaveLength(personalCount);
    expect(click).toHaveBeenCalledOnce();
  } finally { createURL.mockRestore(); click.mockRestore(); }
});

it("shows company API errors without substituting personal data or totals", async () => {
  server.use(http.get("*/api/v1/reports/time/entries", () => HttpResponse.json({ message: "Forbidden" }, { status: 403 })));
  renderPage();
  await screen.findByText("Моя робота");
  fireEvent.click(screen.getByRole("tab", { name: "Усі", exact: true }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Недостатньо прав");
  expect(screen.queryByText("Моя робота")).toBeNull();
  expect(screen.queryByText("1 хв")).toBeNull();
});

it("hides cached company rows when the required permission is removed", async () => {
  const { rerender } = renderPage();
  fireEvent.click(screen.getByRole("tab", { name: "Усі", exact: true }));
  await screen.findByText("Колега 1");
  state.permissions = ["time_entries.view_own"];
  rerender(<MemoryRouter><ActivitiesPage /></MemoryRouter>);
  expect(await screen.findByText("Моя робота")).toBeInTheDocument();
  expect(screen.queryByText("Колега 1")).toBeNull();
  expect(screen.queryByRole("tab", { name: "Усі", exact: true })).toBeNull();
});
