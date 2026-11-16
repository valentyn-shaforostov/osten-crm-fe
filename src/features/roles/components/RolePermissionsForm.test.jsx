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

  it("selects and clears an entire group while preserving other permissions", async () => {
    const onSave = vi.fn(); const user = userEvent.setup();
    renderWithQuery(<RolePermissionsForm available={permissions} selected={["users.view", "clients.view"]} onSave={onSave} />);
    const group = screen.getByRole("checkbox", { name: "Вибрати всі дозволи: Співробітники" });
    expect(group).toBePartiallyChecked();
    await user.click(group);
    expect(group).toBeChecked();
    await user.click(screen.getByRole("button", { name: "Зберегти зміни" }));
    expect(onSave).toHaveBeenLastCalledWith(["users.view", "clients.view", "users.manage"]);
    await user.click(group);
    expect(group).not.toBeChecked();
    expect(group).not.toBePartiallyChecked();
    await user.click(screen.getByRole("button", { name: "Зберегти зміни" }));
    expect(onSave).toHaveBeenLastCalledWith(["clients.view"]);
  });

  it("updates group state after individual selection and resets on cancel", async () => {
    const user = userEvent.setup();
    renderWithQuery(<RolePermissionsForm available={permissions} selected={[]} onSave={vi.fn()} />);
    const group = screen.getByRole("checkbox", { name: "Вибрати всі дозволи: Співробітники" });
    expect(group).not.toBeChecked();
    await user.click(screen.getByRole("checkbox", { name: /Управління/ }));
    expect(group).toBePartiallyChecked();
    await user.click(group);
    expect(group).toBeChecked();
    await user.click(screen.getByRole("button", { name: "Скасувати" }));
    expect(group).not.toBeChecked();
    expect(group).not.toBePartiallyChecked();
  });

});
