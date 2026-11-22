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
  it("opens payment registration instead of writing paid_amount", async () => {
    const user = userEvent.setup();
    const onMarkPaid = vi.fn();
    renderWithQuery(<InvoicesTable invoices={[invoice]} canEdit onMarkPaid={onMarkPaid} onView={vi.fn()} onEdit={vi.fn()} onDownload={vi.fn()} onDelete={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "Додати платіж" }));
    expect(onMarkPaid).toHaveBeenCalledWith(invoice);
  });

  it("does not show the action for paid invoices or in read-only mode", () => {
    const { rerender } = renderWithQuery(<InvoicesTable invoices={[{ ...invoice, payment_status: "paid" }]} canEdit onMarkPaid={vi.fn()} onView={vi.fn()} onEdit={vi.fn()} onDownload={vi.fn()} onDelete={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "Додати платіж" })).not.toBeInTheDocument();

    rerender(<InvoicesTable invoices={[invoice]} canEdit={false} onMarkPaid={vi.fn()} onView={vi.fn()} onEdit={vi.fn()} onDownload={vi.fn()} onDelete={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "Додати платіж" })).not.toBeInTheDocument();
  });

  it("shows act actions only when explicitly enabled by project finance", async () => {
    const user = userEvent.setup(); const onAct = vi.fn();
    const { rerender } = renderWithQuery(<InvoicesTable invoices={[invoice]} canEdit={false} onAct={onAct} onView={vi.fn()} onEdit={vi.fn()} onDownload={vi.fn()} onDelete={vi.fn()} onMarkPaid={vi.fn()} />);
    expect(screen.queryByRole("button", { name: /Акт виконаних робіт/ })).not.toBeInTheDocument();
    rerender(<InvoicesTable invoices={[invoice]} canEdit={false} enableActs onAct={onAct} onView={vi.fn()} onEdit={vi.fn()} onDownload={vi.fn()} onDelete={vi.fn()} onMarkPaid={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: /Акт виконаних робіт/ })); expect(onAct).toHaveBeenCalledWith(invoice);
  });
});
