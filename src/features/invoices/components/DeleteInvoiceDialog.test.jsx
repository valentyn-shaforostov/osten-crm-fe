import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DeleteInvoiceDialog } from "@/features/invoices/components/DeleteInvoiceDialog";
import { renderWithQuery } from "@/test/test-utils";

describe("DeleteInvoiceDialog", () => {
  it("warns when an invoice contains payment information", () => { renderWithQuery(<DeleteInvoiceDialog invoice={{ id: "i1", paid_amount: "5000.00" }} onConfirm={vi.fn()} onClose={vi.fn()} />); expect(screen.getByText(/містить інформацію про оплату/)).toBeInTheDocument(); });
  it("does not show the payment warning for an unpaid invoice", () => { renderWithQuery(<DeleteInvoiceDialog invoice={{ id: "i1", paid_amount: "0.00" }} onConfirm={vi.fn()} onClose={vi.fn()} />); expect(screen.queryByText(/містить інформацію про оплату/)).not.toBeInTheDocument(); });
});
