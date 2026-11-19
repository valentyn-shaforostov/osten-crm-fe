import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import * as api from "@/features/leads/api/leads.api";
import { server } from "@/test/server";

const csrf = http.get("*/api/v1/auth/csrf", () => HttpResponse.json({ token: "csrf-leads" }));
describe("leads API", () => {
  it("forwards server search, filtering, sorting and pagination", async () => { server.use(http.get("*/api/v1/leads", ({ request }) => { const params = new URL(request.url).searchParams; expect(params.get("search")).toBe("LEAD-000001"); expect(params.get("stage_id")).toBe("stage-1"); expect(params.get("sort")).toBe("created_at"); expect(params.get("order")).toBe("desc"); expect(params.get("page")).toBe("2"); return HttpResponse.json({ leads: [{ id: "l1" }], total: 21 }); })); await expect(api.getLeads({ search: "LEAD-000001", stage_id: "stage-1", sort: "created_at", order: "desc", page: 2 })).resolves.toMatchObject({ items: [{ id: "l1" }], total: 21 }); });
  it("uses dedicated stage, status and responsible endpoints", async () => { server.use(csrf, http.patch("*/api/v1/leads/l1/stage", async ({ request }) => HttpResponse.json({ lead: { id: "l1", ...await request.json() } })), http.patch("*/api/v1/leads/l1/status", async ({ request }) => HttpResponse.json({ lead: { id: "l1", ...await request.json() } })), http.patch("*/api/v1/leads/l1/responsible", async ({ request }) => HttpResponse.json({ lead: { id: "l1", ...await request.json() } }))); await expect(api.changeLeadStage("l1", "s5")).resolves.toMatchObject({ stage_id: "s5" }); await expect(api.changeLeadStatus("l1", { status: "rejected", rejection_reason_id: "r1" })).resolves.toMatchObject({ status: "rejected" }); await expect(api.assignLead("l1", null)).resolves.toMatchObject({ responsible_user_id: null }); });
  it("performs create-client conversion with contacts in one atomic request only", async () => { const conversionCalls = vi.fn(); const forbiddenCall = vi.fn(); const payload = { client: { mode: "create", data: { name: "Іван", contacts: [{ full_name: "Олена", is_primary: true }] } }, project: { name: "Стягнення онлайн" } }; server.use(csrf, http.post("*/api/v1/leads/l1/conversion", async ({ request }) => { conversionCalls(); expect(request.headers.get("x-csrf-token")).toBe("csrf-leads"); expect(await request.json()).toEqual(payload); return HttpResponse.json({ conversion: { conversion_status: "converted", client: { id: "c1" }, project: { id: "p1" } } }); }), http.post("*/api/v1/clients", () => { forbiddenCall(); return HttpResponse.error(); }), http.post("*/api/v1/projects", () => { forbiddenCall(); return HttpResponse.error(); }), http.patch("*/api/v1/leads/l1/stage", () => { forbiddenCall(); return HttpResponse.error(); })); const result = await api.convertLead("l1", payload); expect(result).toMatchObject({ conversion_status: "converted", client: { id: "c1" }, project: { id: "p1" } }); expect(conversionCalls).toHaveBeenCalledTimes(1); expect(forbiddenCall).not.toHaveBeenCalled(); });
  it("uses the nested existing-client conversion contract", async () => { const payload = { client: { mode: "existing", existing_client_id: "c1" }, project: { name: "Проєкт", manager_id: "u1" } }; server.use(csrf, http.post("*/api/v1/leads/l1/conversion", async ({ request }) => { expect(await request.json()).toEqual(payload); return HttpResponse.json({ conversion: { conversion_status: "converted", client: { id: "c1" }, project: { id: "p1" } } }); })); await expect(api.convertLead("l1", payload)).resolves.toMatchObject({ conversion_status: "converted" }); });
  it("loads conversion state and normalizes the client_matches list wrapper", async () => { server.use(http.get("*/api/v1/leads/l1/conversion", () => HttpResponse.json({ conversion: { conversion_status: "converted" } })), http.get("*/api/v1/leads/l1/conversion/client-matches", () => HttpResponse.json({ client_matches: [{ client_id: "c1", client_name: "Існуючий клієнт", match_reason: "phone" }] }))); await expect(api.getConversion("l1")).resolves.toMatchObject({ conversion_status: "converted" }); await expect(api.getClientMatches("l1")).resolves.toMatchObject({ items: [{ client_id: "c1", client_name: "Існуючий клієнт" }] }); });
});


describe("agency attribution API", () => {
  it("loads configuration and replaces all rules with CSRF, excluding response metadata", async () => {
    const rule = { agency_id: "agency-api", field: "utm_term", operator: "contains", pattern: "partner", priority: "10", is_active: false };
    server.use(csrf,
      http.get("*/api/v1/lead-agency-attribution", () => HttpResponse.json({ data: { fallback_agency_id: "agency-api", rules: [rule], updated_at: "today" } })),
      http.put("*/api/v1/lead-agency-attribution", async ({ request }) => {
        expect(request.headers.get("x-csrf-token")).toBe("csrf-leads");
        expect(await request.json()).toEqual({ fallback_agency_id: "agency-api", rules: [{ ...rule, priority: 10 }] });
        return HttpResponse.json({ fallback_agency_id: "agency-api", rules: [rule] });
      }),
    );
    const config = await api.getAgencyAttribution();
    expect(config.updated_at).toBe("today");
    await api.replaceAgencyAttribution({ ...config, rules: [{ ...rule, id: "server-rule-id" }] });
  });
});
