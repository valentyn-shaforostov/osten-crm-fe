import { describe, expect, it, vi } from "vitest";
import { invoiceSchema } from "@/features/invoices/utils/invoiceValidation";
import { decimalToMinor, downloadPdfResponse, formatMoney, safePdfFilename, subtractMoney } from "@/features/invoices/utils/money";

const valid = { issue_date: "2026-10-30", due_date: "", description: "Правнича допомога", amount: "20000.00", paid_amount: "5000.00", currency: "UAH", notes: "" };
describe("invoice money and validation", () => {
  it("uses exact minor-unit arithmetic for partial payment", () => { expect(decimalToMinor("20000.00")).toBe(2000000n); expect(subtractMoney("20000.00", "5000.00")).toBe("15000.00"); expect(formatMoney("15000.00", "UAH")).toBe("15\u00a0000,00\u00a0₴"); });
  it("rejects invalid amounts and overpayment", () => { expect(invoiceSchema.safeParse(valid).success).toBe(true); expect(invoiceSchema.safeParse({ ...valid, amount: "0" }).success).toBe(false); expect(invoiceSchema.safeParse({ ...valid, amount: "1.999" }).success).toBe(false); expect(invoiceSchema.safeParse({ ...valid, paid_amount: "20001" }).success).toBe(false); });
  it("rejects a due date before issue date", () => { expect(invoiceSchema.safeParse({ ...valid, due_date: "2026-10-29" }).success).toBe(false); });
  it("sanitizes PDF filenames", () => { expect(safePdfFilename("attachment; filename=Invoice_INV-1.pdf", "INV-1")).toBe("Invoice_INV-1.pdf"); expect(safePdfFilename("attachment; filename=../../bad.pdf", "INV-1")).toBe(".._.._bad.pdf"); });
  it("downloads a PDF blob and releases its temporary URL", () => { const create = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:test"); const revoke = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {}); const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {}); downloadPdfResponse({ data: new Blob(["pdf"], { type: "application/pdf" }), headers: { "content-type": "application/pdf", "content-disposition": "attachment; filename=Invoice_INV-1.pdf" } }, "INV-1"); expect(create).toHaveBeenCalledOnce(); expect(click).toHaveBeenCalledOnce(); expect(revoke).toHaveBeenCalledWith("blob:test"); create.mockRestore(); revoke.mockRestore(); click.mockRestore(); });
});
