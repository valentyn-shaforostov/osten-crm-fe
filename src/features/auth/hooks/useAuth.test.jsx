import { http, HttpResponse } from "msw";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { getCsrfToken } from "@/api/client";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { server } from "@/test/server";
import { renderWithQuery } from "@/test/test-utils";

const employee = { id: "1", email: "employee@example.com", first_name: "Іван", last_name: "Петренко", is_active: true };

function AuthProbe() {
  const { user, isAuthenticated, isLoading, login, logout, logoutError, hasPermission } = useAuth();
  return <div><span>{isLoading ? "loading" : isAuthenticated ? user.email : "guest"}</span>{logoutError && <span role="alert">{logoutError.status}</span>}<span>{hasPermission("users.view") ? "users-visible" : "users-hidden"}</span><button onClick={() => login({ email: employee.email, password: "password" }).catch(() => {})}>login</button><button onClick={() => logout().catch(() => {})}>logout</button></div>;
}

describe("useAuth", () => {
  it("checks /me and restores a session, including after a new app mount", async () => {
    let checks = 0;
    server.use(
      http.get("*/api/v1/auth/me", () => { checks += 1; return HttpResponse.json(employee); }),
      http.get("*/api/v1/auth/csrf", () => HttpResponse.json({ csrf_token: "csrf-restored" })),
    );
    const first = renderWithQuery(<AuthProbe />);
    expect(screen.getByText("loading")).toBeInTheDocument();
    expect(await screen.findByText(employee.email)).toBeInTheDocument();
    await waitFor(() => expect(getCsrfToken()).toBe("csrf-restored"));
    first.unmount();
    renderWithQuery(<AuthProbe />);
    expect(await screen.findByText(employee.email)).toBeInTheDocument();
    expect(checks).toBe(2);
  });

  it("treats a 401 as unauthenticated without retrying", async () => {
    const me = vi.fn(() => new HttpResponse(null, { status: 401 }));
    server.use(http.get("*/api/v1/auth/me", me));
    renderWithQuery(<AuthProbe />);
    expect(await screen.findByText("guest")).toBeInTheDocument();
    expect(me).toHaveBeenCalledTimes(1);
  });

  it("logs out and clears user and CSRF state", async () => {
    server.use(
      http.get("*/api/v1/auth/me", () => HttpResponse.json(employee)),
      http.get("*/api/v1/auth/csrf", () => HttpResponse.json({ token: "csrf" })),
      http.post("*/api/v1/auth/logout", () => new HttpResponse(null, { status: 204 })),
    );
    const user = userEvent.setup();
    const { client } = renderWithQuery(<AuthProbe />);
    const projectKey = ["projects", "detail", "private"];
    const clientKey = ["clients", "detail", "private"];
    client.setQueryData(projectKey, { name: "Попередній проєкт" });
    client.setQueryData(clientKey, { name: "Попередній клієнт" });
    expect(await screen.findByText(employee.email)).toBeInTheDocument();
    await waitFor(() => expect(getCsrfToken()).toBe("csrf"));
    await user.click(screen.getByRole("button", { name: "logout" }));
    expect(await screen.findByText("guest")).toBeInTheDocument();
    expect(getCsrfToken()).toBeNull();
    expect(client.getQueryData(projectKey)).toBeUndefined();
    expect(client.getQueryData(clientKey)).toBeUndefined();
  });

  it("keeps the session visible when the server cannot log out", async () => {
    server.use(
      http.get("*/api/v1/auth/me", () => HttpResponse.json(employee)),
      http.get("*/api/v1/auth/csrf", () => HttpResponse.json({ token: "csrf" })),
      http.post("*/api/v1/auth/logout", () => new HttpResponse(null, { status: 500 })),
    );
    const user = userEvent.setup();
    renderWithQuery(<AuthProbe />);
    expect(await screen.findByText(employee.email)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "logout" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("500");
    expect(screen.getByText(employee.email)).toBeInTheDocument();
    expect(getCsrfToken()).toBe("csrf");
  });

  it("loads the complete /me profile with permissions immediately after login", async () => {
    let authenticated = false;
    server.use(
      http.get("*/api/v1/auth/me", () => authenticated
        ? HttpResponse.json({ ...employee, role: { code: "lawyer" }, permissions: ["users.view"] })
        : new HttpResponse(null, { status: 401 })),
      http.post("*/api/v1/auth/login", () => {
        authenticated = true;
        return HttpResponse.json(employee);
      }),
      http.get("*/api/v1/auth/csrf", () => HttpResponse.json({ token: "csrf-after-login" })),
    );
    const user = userEvent.setup();
    renderWithQuery(<AuthProbe />);
    expect(await screen.findByText("guest")).toBeInTheDocument();
    expect(screen.getByText("users-hidden")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "login" }));
    expect(await screen.findByText("users-visible")).toBeInTheDocument();
  });
});
