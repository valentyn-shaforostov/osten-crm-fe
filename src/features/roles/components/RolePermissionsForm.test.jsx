import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RolePermissionsForm } from "@/features/roles/components/RolePermissionsForm";
import { renderWithQuery } from "@/test/test-utils";

describe("RolePermissionsForm", () => {
  const permissions = ["users.view", "users.manage", "clients.view", "projects.view", { code: "cases.assign", name: "Призначення справ" }];

  it("groups registry permissions dynamically and submits the full selection once", async () => {
    const onSave = vi.fn(); const user = userEvent.setup();
    renderWithQuery(<RolePermissionsForm available={permissions} selected={["users.view"]} onSave={onSave} />);
    expect(screen.getByText("Співробітники")).toBeInTheDocument();
    expect(screen.getByText("Клієнти")).toBeInTheDocument();
    expect(screen.getByText("Проєкти")).toBeInTheDocument();
    expect(screen.getByText("Справи")).toBeInTheDocument();
    expect(screen.queryByText("users.view")).not.toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: /Управління/ }));
    await user.click(screen.getByRole("button", { name: "Зберегти зміни" }));
    expect(onSave).toHaveBeenCalledOnce();
    expect(onSave).toHaveBeenCalledWith(["users.view", "users.manage"]);
  });

});
