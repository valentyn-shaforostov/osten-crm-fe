import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FinanceSummary } from "@/features/invoices/components/FinanceSummary";
import { renderWithQuery } from "@/test/test-utils";

describe("FinanceSummary", () => {
  it("renders currencies independently without conversion", () => { renderWithQuery(<FinanceSummary query={{ data: { currencies: [{ currency: "UAH", total_invoiced: "15000.00", total_paid: "5000.00", total_outstanding: "10000.00", invoice_count: 2 }, { currency: "USD", total_invoiced: "100.00", total_paid: "100.00", total_outstanding: "0.00", invoice_count: 1 }] } }} />); expect(screen.getByText("UAH")).toBeInTheDocument(); expect(screen.getByText("USD")).toBeInTheDocument(); expect(document.body).toHaveTextContent("15 000,00 ₴"); expect(document.body).toHaveTextContent("100,00 $"); });
  it("shows empty and error states", () => { const { rerender } = renderWithQuery(<FinanceSummary query={{ data: {} }} />); expect(screen.getByText("Фінансові підсумки ще відсутні")).toBeInTheDocument(); rerender(<FinanceSummary query={{ isError: true, error: { status: 500 } }} />); expect(screen.getByText(/серверна помилка/i)).toBeInTheDocument(); });
});
