import { focusManager, onlineManager } from "@tanstack/react-query";
import { beforeEach, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { http, HttpResponse } from "msw";
import { server } from "@/test/server";
import { renderWithQuery } from "@/test/test-utils";
import { NotificationBell } from "./NotificationBell";
import { clearAuthenticatedState } from "@/features/auth/hooks/useAuth";
import { notificationKeys } from "../hooks/useNotifications";

const item = { id: "n1", title: "Вам призначено завдання", message: "Підготувати позов", entity_type: "task", entity_id: "t1", created_at: "2026-11-12T12:35:00Z", is_read: false, read_at: null, target: {} };
let rows;
let reads;
let listCalls;
let countCalls;
beforeEach(() => {
  rows = [{ ...item }]; reads = 0; listCalls = 0; countCalls = 0;
  server.use(
    http.get("*/auth/csrf", () => HttpResponse.json({ csrf_token: "test" })),
    http.get("*/notifications/unread-count", () => { countCalls++; return HttpResponse.json({ count: rows.filter((r) => !r.is_read).length }); }),
    http.get("*/notifications", ({ request }) => { listCalls++; const page = Number(new URL(request.url).searchParams.get("page")); return HttpResponse.json({ items: page === 1 ? rows : [{ ...item, id: "n2" }], total: rows.length, page, page_size: 20 }); }),
    http.patch("*/notifications/:id/read", ({ request }) => { expect(request.headers.get("X-CSRF-Token")).toBe("test"); reads++; rows[0].is_read = true; return HttpResponse.json(rows[0]); }),
    http.patch("*/notifications/:id/unread", () => { rows[0].is_read = false; return HttpResponse.json(rows[0]); }),
    http.post("*/notifications/read-all", () => { rows.forEach((r) => { r.is_read = true; }); return HttpResponse.json({ count: 1 }); }),
  );
});
function renderBell(userId = "u1") {
  return renderWithQuery(<MemoryRouter><NotificationBell userId={userId} /><Routes><Route path="/" element={null} /><Route path="/tasks/t1" element={<p>Картка завдання</p>} /></Routes></MemoryRouter>);
}
async function open() { fireEvent.click(screen.getByRole("button", { name: /^Сповіщення/ })); await screen.findByText(item.title); }

it("loads only count until opened, never reads on display, closes with Escape and restores focus", async () => {
  renderBell();
  expect(screen.queryByTestId("notification-unread-dot")).not.toBeInTheDocument();
  await screen.findByTestId("notification-unread-dot");
  expect(listCalls).toBe(0);
  const bell = screen.getByRole("button", { name: /Сповіщення/ }); bell.focus();
  await open();
  expect(reads).toBe(0);
  expect(screen.getByText("12.11.2026, 14:35")).toBeInTheDocument();
  fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(bell).toHaveFocus();
});
it("reads, unreads and reads all without double submitting or changing route on status action", async () => {
  renderBell(); await open();
  fireEvent.click(screen.getByRole("button", { name: "Позначити як прочитане" }));
  await screen.findByRole("button", { name: "Позначити як непрочитане" });
  expect(reads).toBe(1);
  await waitFor(() => expect(screen.queryByTestId("notification-unread-dot")).not.toBeInTheDocument());
  fireEvent.click(screen.getByRole("button", { name: "Позначити як непрочитане" }));
  await screen.findByTestId("notification-unread-dot");
  fireEvent.click(screen.getByRole("button", { name: "Позначити всі як прочитані" }));
  await waitFor(() => expect(screen.queryByTestId("notification-unread-dot")).not.toBeInTheDocument());
  expect(screen.getByRole("dialog")).toBeInTheDocument();
});
it("marks read before navigating to existing task route", async () => {
  renderBell(); await open(); fireEvent.click(screen.getByRole("button", { name: /Вам призначено/ }));
  await screen.findByText("Картка завдання"); expect(reads).toBe(1); expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});
it("keeps unread state and shows safe error on mutation failure", async () => {
  server.use(http.patch("*/notifications/:id/read", () => HttpResponse.json({ detail: "private" }, { status: 404 })));
  renderBell(); await open(); fireEvent.click(screen.getByRole("button", { name: "Позначити як прочитане" }));
  await screen.findByText("Сповіщення або пов’язаний запис більше недоступні.");
  expect(screen.queryByText("private")).not.toBeInTheDocument();
  expect(screen.getByTestId("notification-unread-dot")).toBeInTheDocument();
});
it("supports empty, error and retry states and outside close", async () => {
  server.use(http.get("*/notifications", () => new HttpResponse(null, { status: 500 })));
  renderBell(); fireEvent.click(screen.getByRole("button", { name: /^Сповіщення/ }));
  await screen.findByText("Не вдалося завантажити сповіщення");
  server.use(http.get("*/notifications", () => HttpResponse.json({ items: [], total: 0, page: 1, page_size: 20 })));
  fireEvent.click(screen.getByText("Спробувати ще раз")); await screen.findByText("Сповіщень поки немає");
  const dialog = screen.getByRole("dialog");
  vi.spyOn(dialog, "getBoundingClientRect").mockReturnValue({ left: 10, top: 10, right: 300, bottom: 400 });
  fireEvent.pointerDown(dialog, { clientX: 1, clientY: 1 });
  fireEvent.click(dialog, { clientX: 1, clientY: 1 });
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});
it("does not show a dot on count failure and does not request without user", async () => {
  const view = renderBell(null); await act(async () => {}); expect(countCalls).toBe(0); view.unmount();
  server.use(http.get("*/notifications/unread-count", () => new HttpResponse(null, { status: 500 })));
  renderBell(); await act(async () => {}); expect(screen.queryByTestId("notification-unread-dot")).not.toBeInTheDocument();
});
it("clears all users notification caches on logout", async () => {
  const { client } = renderBell(); await screen.findByTestId("notification-unread-dot");
  client.setQueryData(notificationKeys.list("other"), { pages: [{ items: [item] }], pageParams: [1] });
  await act(() => clearAuthenticatedState(client));
  expect(client.getQueriesData({ queryKey: notificationKeys.all })).toEqual([]);
});
it("loads next server page and deduplicates overlapping records", async () => {
  server.use(http.get("*/notifications", ({ request }) => {
    const page = Number(new URL(request.url).searchParams.get("page"));
    return HttpResponse.json({ items: page === 1 ? [item] : [item, { ...item, id: "n2", title: "Друге сповіщення" }], total: 21, page, page_size: 20 });
  }));
  renderBell(); await open(); fireEvent.click(screen.getByText("Показати ще"));
  await screen.findByText("Друге сповіщення"); expect(screen.getAllByText(item.title)).toHaveLength(1);
  expect(screen.queryByText("Показати ще")).not.toBeInTheDocument();
});
it("polls count every 30 seconds without polling closed list, stops on unmount", async () => {
  vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
  try {
    const view = renderBell(); await screen.findByTestId("notification-unread-dot");
    await act(async () => { await vi.advanceTimersByTimeAsync(30_000); });
    await waitFor(() => expect(countCalls).toBeGreaterThanOrEqual(2)); expect(listCalls).toBe(0);
    view.unmount(); const calls = countCalls;
    await act(async () => { await vi.advanceTimersByTimeAsync(60_000); });
    expect(countCalls).toBe(calls);
  } finally { vi.useRealTimers(); }
});

it("renders only backend-provided records without role filtering", async () => {
  rows = [{ ...item, entity_type: "lead", title: "Новий лід" }];
  renderBell(); fireEvent.click(screen.getByRole("button", { name: /^Сповіщення/ }));
  await screen.findByText("Новий лід");
  expect(screen.queryByText(item.title)).not.toBeInTheDocument();
});

it("pauses hidden-tab polling and refreshes on focus and reconnect", async () => {
  vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
  try {
    const { client } = renderBell(); await screen.findByTestId("notification-unread-dot");
    act(() => focusManager.setFocused(false)); const before = countCalls;
    await act(async () => { await vi.advanceTimersByTimeAsync(60_000); });
    expect(countCalls).toBe(before);
    await act(async () => focusManager.setFocused(true));
    await waitFor(() => expect(countCalls).toBeGreaterThan(before));
    await waitFor(() => expect(client.isFetching()).toBe(0));
    const focused = countCalls;
    await act(async () => onlineManager.setOnline(false)); await act(async () => onlineManager.setOnline(true));
    await waitFor(() => expect(countCalls).toBeGreaterThan(focused));
  } finally { focusManager.setFocused(undefined); onlineManager.setOnline(true); vi.useRealTimers(); }
});
it("never displays another user's cached notifications", async () => {
  const { client } = renderBell("u2");
  client.setQueryData(notificationKeys.list("u1"), { pages: [{ items: [{ ...item, title: "Приватне іншого користувача" }] }], pageParams: [1] });
  await open(); expect(screen.queryByText("Приватне іншого користувача")).not.toBeInTheDocument();
});
