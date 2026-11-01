import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { InvoiceActForm } from "@/features/invoices/components/acts/InvoiceActForm";
import { renderWithQuery } from "@/test/test-utils";

const props = { invoice: { invoice_number: "INV-000574", currency: "UAH" }, project: { name: "Судова справа", client: { name: "ТОВ Клієнт" } }, onCancel: vi.fn(), isPending: false };
describe("InvoiceActForm", () => {
  it("adds, calculates and removes arbitrary services", async () => { const user = userEvent.setup(); renderWithQuery(<InvoiceActForm {...props} onSubmit={vi.fn()} />); expect(screen.getByDisplayValue("INV-000574")).toHaveAttribute("readonly"); const amounts = screen.getAllByPlaceholderText("0.00"); await user.type(amounts[0], "5000.25"); expect(screen.getByText((_, element) => element?.textContent?.includes("5 000,25") && element.tagName === "P")).toBeInTheDocument(); await user.click(screen.getByRole("button", { name: "Додати послугу" })); expect(screen.getAllByPlaceholderText("0.00")).toHaveLength(2); await user.click(screen.getByRole("button", { name: "Видалити послугу 2" })); expect(screen.getAllByPlaceholderText("0.00")).toHaveLength(1); });
  it("validates a service and submits normalized decimal data", async () => { const user = userEvent.setup(); const onSubmit = vi.fn(); const { container } = renderWithQuery(<InvoiceActForm {...props} onSubmit={onSubmit} />); await user.click(screen.getByRole("button", { name: "Зберегти акт" })); expect(await screen.findByText("Введіть опис послуги")).toBeInTheDocument(); await user.type(container.querySelector("textarea"), "Підготовка позову"); await user.type(screen.getByPlaceholderText("0.00"), "1250,50"); await user.click(screen.getByRole("button", { name: "Зберегти акт" })); expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ items: [expect.objectContaining({ description: "Підготовка позову", amount: "1250.50", sort_order: 0 })] })); });
});
