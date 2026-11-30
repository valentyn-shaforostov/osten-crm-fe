import { expect, it, vi } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import { renderWithQuery } from "@/test/test-utils";
import { NotificationItem } from "./NotificationItem";
import { NotificationPopover } from "./NotificationPopover";

it.each([["task", "list-todo"], ["event", "calendar-days"], ["project", "folder-kanban"], ["lead", "user-round-plus"], ["unknown", "bell"]])("uses category icon for %s", (entityType, icon) => {
  const open = vi.fn(); const toggle = vi.fn();
  const { container } = renderWithQuery(<ul><NotificationItem title={"Довгий заголовок ".repeat(40)} message="Повідомлення" createdAt="2026-11-12T12:35:00Z" entityType={entityType} isRead={false} onOpen={open} onToggleRead={toggle} /></ul>);
  expect(container.querySelector(`.lucide-${icon}`)).toBeInTheDocument();
  expect(screen.getByText("Непрочитане.")).toBeInTheDocument(); expect(open).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Позначити як прочитане" }));
  expect(toggle).toHaveBeenCalledTimes(1); expect(open).not.toHaveBeenCalled();
});
it("traps keyboard focus in the panel", () => {
  renderWithQuery(<NotificationPopover onClose={vi.fn()} onReadAll={vi.fn()} canReadAll><button>Перша дія</button><button>Остання дія</button></NotificationPopover>);
  screen.getByText("Остання дія").focus(); fireEvent.keyDown(document.activeElement, { key: "Tab" });
  expect(screen.getByRole("button", { name: "Закрити сповіщення" })).toHaveFocus();
  fireEvent.keyDown(document.activeElement, { key: "Tab", shiftKey: true }); expect(screen.getByText("Остання дія")).toHaveFocus();
});
