import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { SessionList } from "@/features/auth/components/SessionList";
import { authQueryKey } from "@/features/auth/hooks/useAuth";
import { sessionsQueryKey } from "@/features/auth/hooks/useSessions";
import { server } from "@/test/server";
import { createTestQueryClient, renderWithQuery } from "@/test/test-utils";

const currentSession = { id: "current", is_current: true, created_at: "2026-10-25T10:00:00Z", last_active_at: "2026-10-25T11:00:00Z" };
const otherSession = { id: "other", is_current: false, created_at: "2026-10-23T10:00:00Z", expires_at: "2026-11-01T10:00:00Z" };

function renderSessions() {
  const client = createTestQueryClient();
  client.setQueryData(authQueryKey, { id: "user", email: "employee@example.com" });
  const router = createMemoryRouter([
    { path: "/settings/security", element: <SessionList /> },
    { path: "/login", element: <div>login page</div> },
  ], { initialEntries: ["/settings/security"] });
  return { client, router, ...renderWithQuery(<RouterProvider router={router} />, { client }) };
}

describe("SessionList", () => {
  it("loads sessions and marks the current session", async () => {
    server.use(http.get("*/api/v1/auth/sessions", () => HttpResponse.json([currentSession, otherSession])));
    renderSessions();
    expect(screen.getByText("Завантажуємо активні сеанси…")).toBeInTheDocument();
    expect(await screen.findByText("Поточний сеанс")).toBeInTheDocument();
    expect(screen.getByText("Активний сеанс")).toBeInTheDocument();
  });

  it("confirms, revokes another session, and refreshes the list", async () => {
    let sessions = [otherSession];
    server.use(
      http.get("*/api/v1/auth/sessions", () => HttpResponse.json(sessions)),
      http.get("*/api/v1/auth/csrf", () => HttpResponse.json({ token: "csrf" })),
      http.delete("*/api/v1/auth/sessions/other", ({ request }) => {
        expect(request.headers.get("x-csrf-token")).toBe("csrf");
        sessions = [];
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const user = userEvent.setup();
    renderSessions();
    await screen.findByText("Активний сеанс");
    await user.click(screen.getByRole("button", { name: "Завершити сеанс" }));
    const dialog = screen.getByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "Завершити" }));
    expect(await screen.findByText("Сеанс успішно завершено")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("Активних сеансів не знайдено.")).toBeInTheDocument());
  });

  it("clears auth state and redirects when revoking the current session", async () => {
    server.use(
      http.get("*/api/v1/auth/sessions", () => HttpResponse.json([currentSession])),
      http.get("*/api/v1/auth/csrf", () => HttpResponse.json({ token: "csrf" })),
      http.delete("*/api/v1/auth/sessions/current", () => new HttpResponse(null, { status: 204 })),
    );
    const user = userEvent.setup();
    const { client, router } = renderSessions();
    await screen.findByText("Поточний сеанс");
    await user.click(screen.getByRole("button", { name: "Завершити сеанс" }));
    await user.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Завершити" }));
    expect(await screen.findByText("login page")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/login");
    expect(client.getQueryData(authQueryKey)).toBeNull();
  });

  it("logs out all sessions and clears auth and session caches", async () => {
    server.use(
      http.get("*/api/v1/auth/sessions", () => HttpResponse.json([currentSession])),
      http.get("*/api/v1/auth/csrf", () => HttpResponse.json({ token: "csrf" })),
      http.post("*/api/v1/auth/logout-all", () => new HttpResponse(null, { status: 204 })),
    );
    const user = userEvent.setup();
    const { client, router } = renderSessions();
    await screen.findByText("Поточний сеанс");
    await user.click(screen.getByRole("button", { name: "Вийти з усіх пристроїв" }));
    await user.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Вийти з усіх пристроїв" }));
    expect(await screen.findByText("login page")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/login");
    expect(client.getQueryData(authQueryKey)).toBeNull();
    expect(client.getQueryData(sessionsQueryKey)).toEqual([]);
  });
});
