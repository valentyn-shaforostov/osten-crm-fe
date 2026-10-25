import { http, HttpResponse } from "msw";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ForgotPasswordForm } from "@/features/auth/components/ForgotPasswordForm";
import { server } from "@/test/server";
import { renderWithQuery } from "@/test/test-utils";

const genericMessage = "Якщо обліковий запис із такою електронною адресою існує";

describe("ForgotPasswordForm", () => {
  it("submits an email and shows a non-enumerating success message", async () => {
    let body;
    server.use(http.post("*/api/v1/auth/forgot-password", async ({ request }) => { body = await request.json(); return new HttpResponse(null, { status: 204 }); }));
    const user = userEvent.setup();
    renderWithQuery(<ForgotPasswordForm />);
    await user.type(screen.getByLabelText("Email"), "employee@example.com");
    await user.click(screen.getByRole("button", { name: "Відновити пароль" }));
    expect(await screen.findByText(new RegExp(genericMessage))).toBeInTheDocument();
    expect(body).toEqual({ email: "employee@example.com" });
  });

  it("does not reveal a missing account returned as 404", async () => {
    server.use(http.post("*/api/v1/auth/forgot-password", () => new HttpResponse(null, { status: 404 })));
    const user = userEvent.setup();
    renderWithQuery(<ForgotPasswordForm />);
    await user.type(screen.getByLabelText("Email"), "missing@example.com");
    await user.click(screen.getByRole("button", { name: "Відновити пароль" }));
    expect(await screen.findByText(new RegExp(genericMessage))).toBeInTheDocument();
  });

  it("shows rate limiting without inventing a countdown", async () => {
    server.use(http.post("*/api/v1/auth/forgot-password", () => new HttpResponse(null, { status: 429 })));
    const user = userEvent.setup();
    renderWithQuery(<ForgotPasswordForm />);
    await user.type(screen.getByLabelText("Email"), "employee@example.com");
    await user.click(screen.getByRole("button", { name: "Відновити пароль" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Забагато запитів. Спробуйте пізніше");
  });
});
