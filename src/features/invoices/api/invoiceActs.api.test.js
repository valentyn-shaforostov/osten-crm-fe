import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { apiClient } from "@/api/client";
import * as api from "@/features/invoices/api/invoiceActs.api";
import { server } from "@/test/server";

describe("invoice acts API", () => {
  it("uses project and invoice ids for reading an act", async () => { server.use(http.get("*/api/v1/projects/project%201/invoices/invoice%201/act", () => HttpResponse.json({ act: { id: "a1" } }))); await expect(api.getInvoiceAct("project 1", "invoice 1")).resolves.toEqual({ id: "a1" }); });
  it("uses CSRF for create, update and delete", async () => { const check = (request) => expect(request.headers.get("x-csrf-token")).toBe("act-csrf"); server.use(http.get("*/api/v1/auth/csrf", () => HttpResponse.json({ token: "act-csrf" })), http.post("*/api/v1/projects/p1/invoices/i1/act", async ({ request }) => { check(request); return HttpResponse.json({ act: { id: "a1", ...await request.json() } }); }), http.patch("*/api/v1/projects/p1/invoices/i1/act", async ({ request }) => { check(request); return HttpResponse.json({ act: { id: "a1", ...await request.json() } }); }), http.delete("*/api/v1/projects/p1/invoices/i1/act", ({ request }) => { check(request); return new HttpResponse(null, { status: 204 }); })); const data = { act_date: "2026-10-31", items: [] }; await expect(api.createInvoiceAct("p1", "i1", data)).resolves.toMatchObject({ id: "a1" }); await expect(api.updateInvoiceAct("p1", "i1", data)).resolves.toMatchObject({ id: "a1" }); await expect(api.deleteInvoiceAct("p1", "i1")).resolves.toBeUndefined(); });
  it("requests the PDF as a blob", async () => { const get = vi.spyOn(apiClient, "get").mockResolvedValueOnce({ data: new Blob(["pdf"]) }); await api.getInvoiceActPdf("p1", "i1"); expect(get).toHaveBeenCalledWith("/projects/p1/invoices/i1/act/pdf", { responseType: "blob" }); get.mockRestore(); });
  it("keeps a missing act as a normalized 404", async () => { server.use(http.get("*/api/v1/projects/p1/invoices/i1/act", () => HttpResponse.json({ detail: "Not found" }, { status: 404 }))); await expect(api.getInvoiceAct("p1", "i1")).rejects.toMatchObject({ status: 404 }); });
});
