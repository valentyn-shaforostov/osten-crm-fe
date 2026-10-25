import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { LoginForm } from "@/features/auth/components/LoginForm";
import { renderWithQuery } from "@/test/test-utils";

describe("LoginForm", () => {
  it("submits valid credentials", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    renderWithQuery(<LoginForm onSubmit={onSubmit} isSubmitting={false} />);
    await user.type(screen.getByLabelText("Email"), "employee@example.com");
    await user.type(screen.getByLabelText("Пароль"), "password");
    await user.click(screen.getByRole("button", { name: "Увійти" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ email: "employee@example.com", password: "password" }));
  });

  it("validates email and required password", async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    renderWithQuery(<LoginForm onSubmit={onSubmit} isSubmitting={false} />);
    await user.type(screen.getByLabelText("Email"), "invalid");
    await user.click(screen.getByRole("button", { name: "Увійти" }));
    expect(await screen.findByText("Введіть коректний email")).toBeInTheDocument();
    expect(screen.getByText("Введіть пароль")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it.each([
    [401, "Невірний email або пароль"],
    [429, "Забагато спроб входу. Спробуйте пізніше"],
    [0, "Сервіс тимчасово недоступний. Спробуйте пізніше"],
    [422, "Перевірте правильність введених даних"],
  ])("shows a safe message for status %s", (status, message) => {
    renderWithQuery(<LoginForm onSubmit={vi.fn()} isSubmitting={false} serverError={{ status }} />);
    expect(screen.getByRole("alert")).toHaveTextContent(message);
  });

  it("disables repeat submission while login is pending", () => {
    renderWithQuery(<LoginForm onSubmit={vi.fn()} isSubmitting />);
    expect(screen.getByRole("button", { name: "Входимо…" })).toBeDisabled();
  });
});
