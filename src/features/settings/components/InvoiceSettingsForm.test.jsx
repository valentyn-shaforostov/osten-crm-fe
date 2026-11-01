import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { InvoiceSettingsForm } from "@/features/settings/components/InvoiceSettingsForm";
import { renderWithQuery } from "@/test/test-utils";

const settings = { issuer_name: "АБ Право", issuer_code: "00123456", iban_by_currency: { USD: "US123456789012345" }, payment_details: { EUR: "SWIFT ABC" } };
describe("InvoiceSettingsForm", () => {
  it("loads, edits and submits complete dictionaries", async () => { const user = userEvent.setup(); const onSubmit = vi.fn(async (payload) => ({ ...settings, ...payload })); renderWithQuery(<InvoiceSettingsForm settings={settings} onSubmit={onSubmit} isPending={false} />); expect(screen.getByLabelText("Код ЄДРПОУ / РНОКПП")).toHaveValue("00123456"); await user.type(screen.getByLabelText("IBAN — гривня (UAH)"), "ua12 3456789012345"); await user.click(screen.getByText("Додаткові реквізити")); expect(screen.getByLabelText("Платіжні реквізити — EUR")).toHaveValue("SWIFT ABC"); await user.click(screen.getByRole("button", { name: "Зберегти налаштування" })); expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ issuer_code: "00123456", iban_by_currency: { UAH: "UA123456789012345", USD: "US123456789012345" }, payment_details: { EUR: "SWIFT ABC" } })); });
  it("keeps invalid input and can cancel dirty changes", async () => { const user = userEvent.setup(); renderWithQuery(<InvoiceSettingsForm settings={settings} onSubmit={vi.fn()} isPending={false} />); const email = screen.getByLabelText("Email"); await user.type(email, "wrong"); await user.click(screen.getByRole("button", { name: "Зберегти налаштування" })); expect(await screen.findByText("Введіть коректний email")).toBeInTheDocument(); expect(email).toHaveValue("wrong"); await user.click(screen.getByRole("button", { name: "Скасувати зміни" })); expect(email).toHaveValue(""); });
  it("disables repeated saving while pending", () => { renderWithQuery(<InvoiceSettingsForm settings={settings} onSubmit={vi.fn()} isPending />); expect(screen.getByRole("button", { name: "Зберігаємо…" })).toBeDisabled(); });
});
