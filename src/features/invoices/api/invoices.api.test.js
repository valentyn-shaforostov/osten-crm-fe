import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import * as api from "@/features/invoices/api/invoices.api";
import { apiClient } from "@/api/client";
import { server } from "@/test/server";

const csrf = http.get("*/api/v1/auth/csrf", () => HttpResponse.json({ token: "invoice-csrf" }));
describe("invoices API", () => {
  it("loads the global list and omits empty filters", async () => { server.use(http.get("*/api/v1/invoices", ({ request }) => { const params = new URL(request.url).searchParams; expect(params.get("project_id")).toBe("p1"); expect(params.get("client_id")).toBeNull(); expect(params.get("payment_status")).toBeNull(); expect(params.get("page")).toBe("2"); return HttpResponse.json({ items: [{ id: "i1", project: { id: "p1" }, client: { id: "c1" } }], total: 21, page: 2, page_size: 20 }); })); await expect(api.getAllInvoices({ project_id: "p1", client_id: "", payment_status: "", page: 2, page_size: 20 })).resolves.toMatchObject({ items: [{ id: "i1" }], total: 21, page: 2, pageSize: 20 }); });
  it("loads invoices, detail and multi-currency summary", async () => { server.use(http.get("*/api/v1/projects/p1/invoices", ({ request }) => { expect(new URL(request.url).searchParams.get("currency")).toBe("UAH"); return HttpResponse.json({ invoices: [{ id: "i1" }], total: 1 }); }), http.get("*/api/v1/projects/p1/invoices/i1", () => HttpResponse.json({ invoice: { id: "i1", amount: "100.00" } })), http.get("*/api/v1/projects/p1/finance/summary", () => HttpResponse.json({ summary: { currencies: [{ currency: "UAH" }, { currency: "USD" }] } }))); await expect(api.getInvoices("p1", { currency: "UAH" })).resolves.toMatchObject({ items: [{ id: "i1" }] }); await expect(api.getInvoice("p1", "i1")).resolves.toMatchObject({ id: "i1" }); await expect(api.getFinanceSummary("p1")).resolves.toMatchObject({ currencies: [{ currency: "UAH" }, { currency: "USD" }] }); });
  it("uses CSRF for create, update and delete", async () => { const check = (request) => expect(request.headers.get("x-csrf-token")).toBe("invoice-csrf"); server.use(csrf, http.post("*/api/v1/projects/p1/invoices", async ({ request }) => { check(request); return HttpResponse.json({ invoice: { id: "i1", ...await request.json() } }); }), http.patch("*/api/v1/projects/p1/invoices/i1", async ({ request }) => { check(request); return HttpResponse.json({ invoice: { id: "i1", ...await request.json() } }); }), http.delete("*/api/v1/projects/p1/invoices/i1", ({ request }) => { check(request); return new HttpResponse(null, { status: 204 }); })); await expect(api.createInvoice("p1", { amount: "100.00" })).resolves.toMatchObject({ id: "i1" }); await expect(api.updateInvoice("p1", "i1", { paid_amount: "50.00" })).resolves.toMatchObject({ paid_amount: "50.00" }); await expect(api.deleteInvoice("p1", "i1")).resolves.toBeUndefined(); });
  it("requests PDF as a binary blob through the authenticated client", async () => { const blob = new Blob(["%PDF-1.7"], { type: "application/pdf" }); const get = vi.spyOn(apiClient, "get").mockResolvedValueOnce({ data: blob, headers: { "content-type": "application/pdf" } }); const response = await api.getInvoicePdf("p1", "i1"); expect(get).toHaveBeenCalledWith("/projects/p1/invoices/i1/pdf", { responseType: "blob" }); expect(response.data).toBe(blob); get.mockRestore(); });
});
it("explains missing client tax code from a binary PDF error response", async () => {
  const data = new Blob([], { type: "application/json" });
  data.text = async () => JSON.stringify({ message: "Invoice PDF requires a tax code (ЄДРПОУ or РНОКПП) on the linked client." });
  const get = vi.spyOn(apiClient, "get").mockRejectedValueOnce({ status: 409, data });
  try { await expect(api.getInvoicePdf("p1", "i1")).rejects.toMatchObject({ status: 409, message: "Для PDF рахунку заповніть ЄДРПОУ або РНОКПП у картці клієнта" }); } finally { get.mockRestore(); }
});

it.each(["blob", "json"])("explains PDF prerequisites from a %s error response", async (format) => {
  const body = {
    message: "Invoice PDF requires issuer name, issuer details, recipient details for this client, payment details for this currency, and a readable Cyrillic TrueType font.",
    request_id: "8f34ec04-5586-4b8f-a33f-6dbee4e81ea5",
  };
  const data = format === "blob" ? new Blob([], { type: "application/json" }) : body;
  if (format === "blob") data.text = async () => JSON.stringify(body);
  const get = vi.spyOn(apiClient, "get").mockRejectedValueOnce({ status: 409, data });
  try {
    await expect(api.getInvoicePdf("p1", "i1")).rejects.toMatchObject({
      status: 409,
      message: "Не вдалося сформувати PDF рахунку. Перевірте найменування та реквізити виконавця, платіжні реквізити для валюти рахунку в налаштуваннях і реквізити клієнта в його картці. Якщо всі дані заповнені, зверніться до адміністратора для перевірки шрифту з підтримкою кирилиці на сервері.",
      data: body,
    });
  } finally { get.mockRestore(); }
});
