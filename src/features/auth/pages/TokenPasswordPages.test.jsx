import { http, HttpResponse } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { AcceptInvitationPage } from "@/features/auth/pages/AcceptInvitationPage";
import { ResetPasswordPage } from "@/features/auth/pages/ResetPasswordPage";
import { server } from "@/test/server";
import { renderWithQuery } from "@/test/test-utils";

function renderPage(path, element) {
  const router = createMemoryRouter([
    { path: "/reset-password", element },
    { path: "/accept-invitation", element },
    { path: "/login", element: <div>login page</div> },
    { path: "/forgot-password", element: <div>forgot page</div> },
  ], { initialEntries: [path] });
  return { router, ...renderWithQuery(<RouterProvider router={router} />) };
}

async function fillPasswords(user, password = "a secure new password", confirmation = password) {
  await user.type(screen.getByLabelText("Новий пароль"), password);
  await user.type(screen.getByLabelText("Підтвердження пароля"), confirmation);
}

describe("ResetPasswordPage", () => {
  it("removes the token from the URL, resets password, and links to login", async () => {
    let body;
    server.use(http.post("*/api/v1/auth/reset-password", async ({ request }) => { body = await request.json(); return new HttpResponse(null, { status: 204 }); }));
    const user = userEvent.setup();
    const { router } = renderPage("/reset-password?token=secret-reset-token", <ResetPasswordPage />);
    await screen.findByRole("heading", { name: "Новий пароль" });
    expect(router.state.location.search).toBe("");
    await fillPasswords(user);
    await user.click(screen.getByRole("button", { name: "Встановити новий пароль" }));
    expect(await screen.findByText("Пароль успішно змінено")).toBeInTheDocument();
    expect(body).toEqual({ token: "secret-reset-token", new_password: "a secure new password" });
    expect(router.state.location.pathname).toBe("/reset-password");
    await user.click(screen.getByRole("link", { name: "Перейти до входу" }));
    expect(await screen.findByText("login page")).toBeInTheDocument();
  });

  it("shows an invalid-link state without a token", () => {
    renderPage("/reset-password", <ResetPasswordPage />);
    expect(screen.getByRole("alert")).toHaveTextContent("Посилання для відновлення пароля недійсне");
  });

  it("handles an expired token", async () => {
    server.use(http.post("*/api/v1/auth/reset-password", () => new HttpResponse(null, { status: 410 })));
    const user = userEvent.setup();
    renderPage("/reset-password?token=expired", <ResetPasswordPage />);
    await fillPasswords(user);
    await user.click(screen.getByRole("button", { name: "Встановити новий пароль" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Посилання недійсне або строк його дії минув");
  });

  it("shows a common-password reason without exposing technical details", async () => {
    server.use(http.post("*/api/v1/auth/reset-password", () => HttpResponse.json({ reason: "common_password" }, { status: 400 })));
    const user = userEvent.setup();
    renderPage("/reset-password?token=valid", <ResetPasswordPage />);
    await fillPasswords(user);
    await user.click(screen.getByRole("button", { name: "Встановити новий пароль" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Цей пароль надто поширений. Оберіть надійніший пароль.");
  });

  it("uses a safe fallback for an unknown reset error", async () => {
    server.use(http.post("*/api/v1/auth/reset-password", () => HttpResponse.json({ detail: "unknown" }, { status: 400 })));
    const user = userEvent.setup();
    renderPage("/reset-password?token=valid", <ResetPasswordPage />);
    await fillPasswords(user);
    await user.click(screen.getByRole("button", { name: "Встановити новий пароль" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Не вдалося виконати запит. Спробуйте пізніше");
  });
});

describe("AcceptInvitationPage", () => {
  it("activates an account without automatically logging in", async () => {
    let body;
    server.use(http.post("*/api/v1/auth/accept-invitation", async ({ request }) => { body = await request.json(); return new HttpResponse(null, { status: 204 }); }));
    const user = userEvent.setup();
    const { router } = renderPage("/accept-invitation?token=invitation-token", <AcceptInvitationPage />);
    await screen.findByRole("heading", { name: "Активація облікового запису" });
    expect(router.state.location.search).toBe("");
    await fillPasswords(user);
    await user.click(screen.getByRole("button", { name: "Активувати обліковий запис" }));
    expect(await screen.findByText("Обліковий запис активовано")).toBeInTheDocument();
    expect(body).toEqual({ token: "invitation-token", password: "a secure new password" });
    expect(router.state.location.pathname).toBe("/accept-invitation");
  });

  it.each([
    [400, { reason: "invalid_token" }],
    [410, null],
  ])("handles invalid or expired invitations (%s)", async (status, body) => {
    server.use(http.post("*/api/v1/auth/accept-invitation", () => body ? HttpResponse.json(body, { status }) : new HttpResponse(null, { status })));
    const user = userEvent.setup();
    renderPage("/accept-invitation?token=invalid", <AcceptInvitationPage />);
    await fillPasswords(user);
    await user.click(screen.getByRole("button", { name: "Активувати обліковий запис" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Запрошення недійсне або строк його дії минув");
  });

  it("validates the invitation password", async () => {
    const user = userEvent.setup();
    renderPage("/accept-invitation?token=valid", <AcceptInvitationPage />);
    await fillPasswords(user, "short", "different");
    await user.click(screen.getByRole("button", { name: "Активувати обліковий запис" }));
    expect(await screen.findByText("Пароль має містити щонайменше 12 символів")).toBeInTheDocument();
    expect(screen.getByText("Паролі не збігаються")).toBeInTheDocument();
  });
});
