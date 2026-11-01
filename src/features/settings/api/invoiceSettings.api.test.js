import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import * as api from "@/features/settings/api/invoiceSettings.api";
import { server } from "@/test/server";

describe("invoice settings API", () => {
  it("loads settings", async () => { server.use(http.get("*/api/v1/settings/invoices", () => HttpResponse.json({ issuer_name: "АБ Право" }))); await expect(api.getInvoiceSettings()).resolves.toMatchObject({ issuer_name: "АБ Право" }); });
  it("patches settings through CSRF client", async () => { server.use(http.get("*/api/v1/auth/csrf", () => HttpResponse.json({ token: "settings-csrf" })), http.patch("*/api/v1/settings/invoices", async ({ request }) => { expect(request.headers.get("x-csrf-token")).toBe("settings-csrf"); const body = await request.json(); expect(body.id).toBeUndefined(); return HttpResponse.json(body); })); await expect(api.updateInvoiceSettings({ issuer_code: "00123456", iban_by_currency: {} })).resolves.toMatchObject({ issuer_code: "00123456" }); });
});
