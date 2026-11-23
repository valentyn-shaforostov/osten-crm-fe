import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { InvoicesTable } from "@/features/invoices/components/InvoicesTable";
import { renderWithQuery } from "@/test/test-utils";

vi.mock("@/features/auth/hooks/useAuth", () => ({ useAuth: () => ({ hasPermission: (code) => code === "payments.create" }) }));

const invoice = {
  id: "i1",
  invoice_number: "INV-000001",
  issue_date: "2026-10-01",
  due_date: "2026-10-15",
  description: "Правнича допомога",
  amount: "1000.00",
  paid_amount: "0.00",
  outstanding_amount: "1000.00",
  currency: "UAH",
  payment_status: "unpaid",
};

describe("InvoicesTable", () => {
  it("shows quick payment only for unpaid editable invoices", () => {
    const { rerender } = renderWithQuery(<InvoicesTable invoices={[invoice]} canEdit onView={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Оплачено" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Додаткові дії рахунку" })).toBeInTheDocument();
    rerender(<InvoicesTable invoices={[{ ...invoice, payment_status: "paid" }]} canEdit onView={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "Оплачено" })).not.toBeInTheDocument();
    rerender(<InvoicesTable invoices={[invoice]} canEdit={false} onView={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "Оплачено" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Додаткові дії рахунку" })).not.toBeInTheDocument();
  });

  it("shows act actions only when explicitly enabled by project finance", async () => {
    const user = userEvent.setup(); const onAct = vi.fn();
    const { rerender } = renderWithQuery(<InvoicesTable invoices={[invoice]} canEdit={false} onAct={onAct} onView={vi.fn()} onEdit={vi.fn()} onDownload={vi.fn()} onDelete={vi.fn()} onMarkPaid={vi.fn()} />);
    expect(screen.queryByRole("button", { name: /Акт виконаних робіт/ })).not.toBeInTheDocument();
    rerender(<InvoicesTable invoices={[invoice]} canEdit={false} enableActs onAct={onAct} onView={vi.fn()} onEdit={vi.fn()} onDownload={vi.fn()} onDelete={vi.fn()} onMarkPaid={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: /Акт виконаних робіт/ })); expect(onAct).toHaveBeenCalledWith(invoice);
  });
});
