import { expect, it } from "vitest";
import { exportTable } from "./exportData";
import { activityColumns, debtColumns, invoiceColumns, userColumns } from "./exportColumns";

it("uses confirmed financial fields and keeps ordinary amounts numeric", () => {
  const columns = debtColumns.filter(({ key }) => ["invoice_amount", "confirmed_paid_amount", "outstanding_amount"].includes(key));
  expect(exportTable([{ invoice_amount: "120.50", paid_amount: "999", confirmed_paid_amount: "20.50", outstanding_amount: "100.00" }], columns)[1]).toEqual([120.5, 20.5, 100]);
});

it("preserves monetary values beyond Excel precision as text", () => {
  const columns = invoiceColumns.filter(({ key }) => key === "amount");
  expect(exportTable([{ amount: "123456789012345.67" }], columns)[1]).toEqual(["123456789012345.67"]);
});

it("uses the activity API rounded_seconds field", () => {
  expect(exportTable([{ duration_seconds: 60, rounded_seconds: 900 }], activityColumns.filter(({ key }) => ["duration_seconds", "rounded_seconds"].includes(key)))[1]).toEqual([60, 900]);
});

it("does not include unlisted user fields in exports", () => {
  const table = exportTable([{ id: "001", first_name: "Олена", email: "test@example.com", password: "secret", permissions: ["admin"], token: "private" }], userColumns);
  expect(table[1][0]).toBe("001");
  expect(table[1][1]).toBe("Олена");
  expect(JSON.stringify(table)).not.toMatch(/secret|private|admin/);
});
