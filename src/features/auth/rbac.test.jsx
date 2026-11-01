import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProtectedRoute } from "@/features/auth/components/ProtectedRoute";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { server } from "@/test/server";
import { renderWithQuery } from "@/test/test-utils";

const owner = { id: "1", email: "owner@example.com", role: { code: "owner" }, permissions: ["users.view", "roles.manage"] };

function Probe() {
  const { hasPermission, isOwner } = useAuth();
  return <div>{isOwner ? "owner" : "member"}:{hasPermission("users.view") ? "allowed" : "denied"}:{hasPermission("users.manage") ? "manage" : "read-only"}</div>;
}

function renderRoute(permission, user = owner) {
  server.use(
    http.get("*/api/v1/auth/me", () => HttpResponse.json(user)),
    http.get("*/api/v1/auth/csrf", () => HttpResponse.json({ token: "csrf" })),
  );
  const router = createMemoryRouter([
    { path: "/forbidden", element: <div>forbidden</div> },
    { element: <ProtectedRoute />, children: [{ path: "/", element: <ProtectedRoute permission={permission}><Probe /></ProtectedRoute> }] },
  ], { initialEntries: ["/"] });
  return renderWithQuery(<RouterProvider router={router} />);
}

describe("RBAC", () => {
  it("exposes backend permissions and owner status without deriving permissions from role", async () => {
    renderRoute("users.view");
    expect(await screen.findByText("owner:allowed:read-only")).toBeInTheDocument();
  });

  it("allows a non-owner when their dynamic permission is present", async () => {
    renderRoute("roles.manage", { ...owner, role: { code: "lawyer" } });
    expect(await screen.findByText("member:allowed:read-only")).toBeInTheDocument();
  });

  it("redirects to forbidden when permission is absent", async () => {
    renderRoute("users.manage");
    expect(await screen.findByText("forbidden")).toBeInTheDocument();
  });

  it("protects projects by dynamic permission rather than role code", async () => {
    renderRoute("projects.view", { ...owner, role: { code: "lawyer" }, permissions: ["projects.view"] });
    expect(await screen.findByText("member:denied:read-only")).toBeInTheDocument();
  });

  it("allows invoice settings with invoices.manage and without projects.view", async () => {
    renderRoute("invoices.manage", { ...owner, role: { code: "accountant" }, permissions: ["invoices.manage"] });
    expect(await screen.findByText("member:denied:read-only")).toBeInTheDocument();
  });
});
