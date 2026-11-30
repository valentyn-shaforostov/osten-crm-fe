import { fireEvent, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { renderWithQuery } from "@/test/test-utils";
import { AppLayout } from "./AppLayout";

vi.mock("@/features/auth/hooks/useAuth", () => ({
  useAuth: () => ({ user: { first_name: "Олена" }, hasPermission: (code) => code === "clients.view" }),
}));
vi.mock("@/features/tasks/components/GlobalActiveTimers", () => ({ GlobalActiveTimers: () => null }));

afterEach(() => vi.unstubAllGlobals());

function renderLayout(desktop) {
  vi.stubGlobal("scrollTo", vi.fn());
  vi.stubGlobal("matchMedia", () => ({ matches: desktop, addEventListener() {}, removeEventListener() {} }));
  renderWithQuery(
    <MemoryRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<h1>Огляд</h1>} />
          <Route path="/clients" element={<h1>Клієнти</h1>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

it("keeps closed navigation out of the mobile accessibility tree, applies RBAC and closes on navigation", async () => {
  renderLayout(false);
  expect(screen.queryByRole("navigation")).toBeNull();
  const trigger = screen.getByRole("button", { name: "Відкрити меню" });
  fireEvent.click(trigger);
  const drawer = screen.getByRole("dialog", { name: "Меню CRM" });
  expect(within(drawer).getByRole("link", { name: "Головна" })).toHaveAttribute("aria-current", "page");
  expect(within(drawer).queryByRole("link", { name: "Проєкти" })).toBeNull();
  fireEvent.click(within(drawer).getByRole("link", { name: "Клієнти" }));
  expect(await screen.findByRole("heading", { name: "Клієнти" })).toBeInTheDocument();
  expect(drawer).not.toBeInTheDocument();
  expect(trigger).toHaveAttribute("aria-expanded", "false");
});

it("restores focus after Escape", () => {
  renderLayout(false);
  const trigger = screen.getByRole("button", { name: "Відкрити меню" });
  trigger.focus();
  fireEvent.click(trigger);
  const drawer = screen.getByRole("dialog", { name: "Меню CRM" });
  fireEvent(drawer, new Event("cancel", { cancelable: true }));
  expect(trigger).toHaveFocus();
  expect(drawer).not.toBeInTheDocument();
});

it("keeps the permitted routes in the desktop sidebar", () => {
  renderLayout(true);
  expect(screen.getByRole("navigation", { name: "Основна навігація" })).toBeInTheDocument();
  expect(screen.queryByRole("dialog")).toBeNull();
});
