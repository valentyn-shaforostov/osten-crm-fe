import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ProtectedRoute } from "@/features/auth/components/ProtectedRoute";
import { LoginPage } from "@/features/auth/pages/LoginPage";
import { server } from "@/test/server";
import { createTestQueryClient, renderWithQuery } from "@/test/test-utils";

const employee = { id: "1", email: "employee@example.com", first_name: "Іван", last_name: "Петренко", is_active: true };

function renderRoutes(initialEntries = ["/"]) {
  const client = createTestQueryClient();
  const router = createMemoryRouter([
    { path: "/login", element: <LoginPage /> },
    { element: <ProtectedRoute />, children: [
      { path: "/", element: <div>dashboard</div> },
      { path: "/reports", element: <div>reports</div> },
    ] },
  ], { initialEntries });
  return { router, ...renderWithQuery(<RouterProvider router={router} />, { client }) };
}

describe("authentication routing", () => {
  it("redirects a guest to login", async () => {
    server.use(http.get("*/api/v1/auth/me", () => new HttpResponse(null, { status: 401 })));
    const { router } = renderRoutes();
    expect(await screen.findByRole("heading", { name: "Вхід до системи" })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/login");
  });

  it("shows the dashboard to an authenticated user", async () => {
    server.use(
      http.get("*/api/v1/auth/me", () => HttpResponse.json(employee)),
      http.get("*/api/v1/auth/csrf", () => HttpResponse.json({ token: "csrf" })),
    );
    renderRoutes();
    expect(await screen.findByText("dashboard")).toBeInTheDocument();
  });

  it("redirects an authenticated user away from login", async () => {
    server.use(
      http.get("*/api/v1/auth/me", () => HttpResponse.json(employee)),
      http.get("*/api/v1/auth/csrf", () => HttpResponse.json({ token: "csrf" })),
    );
    const { router } = renderRoutes(["/login"]);
    expect(await screen.findByText("dashboard")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/");
  });

  it("returns to the requested internal route after login", async () => {
    let authenticated = false;
    server.use(
      http.get("*/api/v1/auth/me", () => authenticated ? HttpResponse.json(employee) : new HttpResponse(null, { status: 401 })),
      http.post("*/api/v1/auth/login", () => { authenticated = true; return HttpResponse.json(employee); }),
      http.get("*/api/v1/auth/csrf", () => HttpResponse.json({ csrf_token: "csrf" })),
    );
    const user = userEvent.setup();
    const { router } = renderRoutes(["/reports"]);
    await screen.findByRole("heading", { name: "Вхід до системи" });
    await user.type(screen.getByLabelText("Email"), employee.email);
    await user.type(screen.getByLabelText("Пароль"), "password");
    await user.click(screen.getByRole("button", { name: "Увійти" }));
    expect(await screen.findByText("reports")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/reports");
  });
});
