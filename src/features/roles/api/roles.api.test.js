import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { getRole, getRolePermissions } from "@/features/roles/api/roles.api";
import { server } from "@/test/server";

describe("roles API normalization", () => {
  it("reads selected permission codes from the role", async () => {
    server.use(http.get("*/api/v1/roles/role-1", () => HttpResponse.json({
      role: { id: "role-1", name: "Юрист", permission_codes: ["users.view", "users.manage"] },
    })));

    await expect(getRole("role-1")).resolves.toMatchObject({
      id: "role-1",
      permissions: ["users.view", "users.manage"],
    });
  });

  it("preserves permissions returned alongside a nested role", async () => {
    server.use(http.get("*/api/v1/roles/role-2", () => HttpResponse.json({
      data: {
        role: { id: "role-2", name: "Менеджер" },
        permissions: [{ code: "users.view" }, { permission_code: "roles.manage" }],
      },
    })));

    await expect(getRole("role-2")).resolves.toMatchObject({
      id: "role-2",
      permissions: ["users.view", "roles.manage"],
    });
  });

  it("loads assigned permissions from the dedicated role endpoint", async () => {
    server.use(http.get("*/api/v1/roles/role-3/permissions", () => HttpResponse.json({
      permissions: [{ code: "users.view" }, "roles.manage"],
    })));

    await expect(getRolePermissions("role-3")).resolves.toEqual(["users.view", "roles.manage"]);
  });
});
