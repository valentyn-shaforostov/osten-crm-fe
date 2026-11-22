import { describe, expect, it, vi } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import {
  createOperationSession,
  financeTabs,
  money,
  normalizeAmount,
  operationError,
  reconciliationRequired,
} from "../utils/finance";
import { installFinanceCacheGuard } from "../hooks/useFinances";
import { invoicePayload } from "@/features/invoices/utils/invoiceValidation";
describe("financial safety", () => {
  it("normalizes decimals without float and rejects invalid inputs", () => {
    expect(normalizeAmount("150000,01")).toBe("150000.01");
    expect(normalizeAmount("9999999999999999.99")).toBe("9999999999999999.99");
    for (const value of ["", "0", "-1", "1e3", "1.001", "1 000", "NaN"])
      expect(() => normalizeAmount(value)).toThrow();
  });
  it("distinguishes null, zero, negative and currencies", () => {
    expect(money(null, "UAH")).toBe("Немає підтверджених даних");
    expect(money("0.00", "UAH")).toContain("0,00");
    expect(money("-10.01", "EUR")).toContain("−10,01");
  });
  it("does not grant company overview to project finance users", () => {
    expect(
      financeTabs((code) =>
        ["finances.project.view", "expenses.project.view"].includes(code),
      ).map(([key]) => key),
    ).toEqual(["expenses"]);
  });
  it("recognizes legacy reconciliation without inferring unpaid", () => {
    expect(
      reconciliationRequired({ payment_reconciliation_status: "required" }),
    ).toBe(true);
    expect(
      reconciliationRequired({
        reconciliation_status: "required",
        confirmed_paid_amount: null,
      }),
    ).toBe(true);
  });
  it("never submits manually edited invoice paid_amount", () => {
    expect(
      invoicePayload({
        amount: "10,20",
        paid_amount: "10",
        due_date: "",
        notes: "",
      }),
    ).not.toHaveProperty("paid_amount");
  });
  it("retries uncertain identical payload with same key and rejects changed payload", async () => {
    const session = createOperationSession(() => "stable-key");
    const send = vi
      .fn()
      .mockRejectedValueOnce({ status: 0 })
      .mockResolvedValue({ id: "payment" });
    await expect(session.submit({ amount: "1.00" }, send)).rejects.toEqual({
      status: 0,
    });
    await expect(session.submit({ amount: "2.00" }, send)).rejects.toThrow();
    await session.submit({ amount: "1.00" }, send);
    expect(send.mock.calls.map((call) => call[1])).toEqual([
      "stable-key",
      "stable-key",
    ]);
  });
  it("blocks duplicate clicks while in flight", async () => {
    const session = createOperationSession(() => "key");
    let resolve;
    const send = vi.fn(
      () =>
        new Promise((done) => {
          resolve = done;
        }),
    );
    const pending = session.submit({}, send);
    await expect(session.submit({}, send)).rejects.toThrow();
    resolve({});
    await pending;
    expect(send).toHaveBeenCalledOnce();
  });
  it("clears finance and invoice caches on permission or user changes", () => {
    const client = new QueryClient();
    client.setQueryData(["auth", "me"], {
      id: "a",
      permissions: ["payments.view"],
    });
    const stop = installFinanceCacheGuard(client);
    client.setQueryData(["finances", "old"], { salary: "secret" });
    client.setQueryData(["invoices", "old"], {});
    client.setQueryData(["auth", "me"], { id: "a", permissions: [] });
    expect(client.getQueryData(["finances", "old"])).toBeUndefined();
    expect(client.getQueryData(["invoices", "old"])).toBeUndefined();
    stop();
    client.clear();
  });
});

it("explains the live backend 422 overpayment response", () => { expect(operationError({ status: 422, message: "Paid amount cannot exceed invoice amount." })).toContain("Сума платежу перевищує залишок"); });
