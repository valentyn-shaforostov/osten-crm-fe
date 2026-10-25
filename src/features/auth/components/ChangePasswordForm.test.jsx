import { http, HttpResponse } from "msw";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ChangePasswordForm } from "@/features/auth/components/ChangePasswordForm";
import { server } from "@/test/server";
import { renderWithQuery } from "@/test/test-utils";

async function fillForm(user, current = "current password", password = "a secure new password", confirmation = password) {
  await user.type(screen.getByLabelText("Поточний пароль"), current);
  await user.type(screen.getByLabelText("Новий пароль"), password);
  await user.type(screen.getByLabelText("Підтвердження нового пароля"), confirmation);
}

describe("ChangePasswordForm", () => {
  it("changes the password with CSRF and clears the fields", async () => {
    let body;
    server.use(
      http.get("*/api/v1/auth/csrf", () => HttpResponse.json({ token: "csrf" })),
      http.post("*/api/v1/auth/change-password", async ({ request }) => {
        body = await request.json();
        expect(request.headers.get("x-csrf-token")).toBe("csrf");
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const user = userEvent.setup();
    renderWithQuery(<ChangePasswordForm />);
    await fillForm(user);
    await user.click(screen.getByRole("button", { name: "Змінити пароль" }));
    expect(await screen.findByText("Пароль успішно змінено")).toBeInTheDocument();
    expect(body).toEqual({ current_password: "current password", new_password: "a secure new password" });
    expect(screen.getByLabelText("Поточний пароль")).toHaveValue("");
    expect(screen.getByLabelText("Новий пароль")).toHaveValue("");
  });

  it("shows an incorrect current password error", async () => {
    server.use(
      http.get("*/api/v1/auth/csrf", () => HttpResponse.json({ token: "csrf" })),
      http.post("*/api/v1/auth/change-password", () => HttpResponse.json({ detail: "invalid" }, { status: 400 })),
    );
    const user = userEvent.setup();
    renderWithQuery(<ChangePasswordForm />);
    await fillForm(user);
    await user.click(screen.getByRole("button", { name: "Змінити пароль" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Поточний пароль вказано неправильно");
  });

  it("validates password length", async () => {
    const user = userEvent.setup();
    renderWithQuery(<ChangePasswordForm />);
    await fillForm(user, "current", "short", "short");
    await user.click(screen.getByRole("button", { name: "Змінити пароль" }));
    expect(await screen.findByText("Пароль має містити щонайменше 12 символів")).toBeInTheDocument();
  });

  it("validates matching passwords", async () => {
    const user = userEvent.setup();
    renderWithQuery(<ChangePasswordForm />);
    await fillForm(user, "current", "a secure new password", "a different password");
    await user.click(screen.getByRole("button", { name: "Змінити пароль" }));
    expect(await screen.findByText("Паролі не збігаються")).toBeInTheDocument();
  });
});
