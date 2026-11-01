import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import * as clientsApi from "@/features/clients/api/clients.api";
import { server } from "@/test/server";

const csrf = http.get("*/api/v1/auth/csrf", () => HttpResponse.json({ token: "test-csrf" }));

describe("clients API", () => {
  it("passes server-side list parameters and normalizes pagination", async () => {
    server.use(http.get("*/api/v1/clients", ({ request }) => {
      const url = new URL(request.url);
      expect(url.searchParams.get("search")).toBe("Остен");
      expect(url.searchParams.get("page")).toBe("2");
      return HttpResponse.json({ items: [{ id: "c1", name: "Остен" }], total: 21, page: 2, page_size: 20 });
    }));
    await expect(clientsApi.getClients({ search: "Остен", page: 2 })).resolves.toMatchObject({ items: [{ id: "c1" }], total: 21, page: 2, pageSize: 20 });
  });

  it("loads a nested client and its contacts", async () => {
    server.use(
      http.get("*/api/v1/clients/c1", () => HttpResponse.json({ client: { id: "c1", name: "Клієнт" } })),
      http.get("*/api/v1/clients/c1/contacts", () => HttpResponse.json({ contacts: [{ id: "p1", full_name: "Контакт" }] })),
    );
    await expect(clientsApi.getClient("c1")).resolves.toMatchObject({ id: "c1" });
    await expect(clientsApi.getClientContacts("c1")).resolves.toEqual([{ id: "p1", full_name: "Контакт" }]);
  });

  it("uses CSRF-protected mutation endpoints", async () => {
    const assertCsrf = (request) => expect(request.headers.get("x-csrf-token")).toBe("test-csrf");
    server.use(
      csrf,
      http.post("*/api/v1/clients", async ({ request }) => { assertCsrf(request); return HttpResponse.json({ client: { id: "c1", ...await request.json() } }); }),
      http.patch("*/api/v1/clients/c1", async ({ request }) => { assertCsrf(request); return HttpResponse.json({ client: { id: "c1", ...await request.json() } }); }),
      http.post("*/api/v1/clients/c1/archive", ({ request }) => { assertCsrf(request); return HttpResponse.json({ client: { id: "c1", is_archived: true } }); }),
      http.post("*/api/v1/clients/c1/restore", ({ request }) => { assertCsrf(request); return HttpResponse.json({ client: { id: "c1", is_archived: false } }); }),
      http.post("*/api/v1/clients/c1/contacts", async ({ request }) => { assertCsrf(request); return HttpResponse.json({ contact: { id: "p1", ...await request.json() } }); }),
      http.patch("*/api/v1/clients/c1/contacts/p1", async ({ request }) => { assertCsrf(request); return HttpResponse.json({ contact: { id: "p1", ...await request.json() } }); }),
      http.delete("*/api/v1/clients/c1/contacts/p1", ({ request }) => { assertCsrf(request); return new HttpResponse(null, { status: 204 }); }),
    );
    await expect(clientsApi.createClient({ name: "Новий", tax_code: "00112233", signatory: "Іваненко Іван" })).resolves.toMatchObject({ id: "c1", name: "Новий", tax_code: "00112233", signatory: "Іваненко Іван" });
    await expect(clientsApi.updateClient("c1", { signatory: null, signatory_position: null, signatory_authority: null })).resolves.toMatchObject({ signatory: null, signatory_position: null, signatory_authority: null });
    await expect(clientsApi.archiveClient("c1")).resolves.toMatchObject({ is_archived: true });
    await expect(clientsApi.restoreClient("c1")).resolves.toMatchObject({ is_archived: false });
    await expect(clientsApi.createClientContact("c1", { full_name: "Особа" })).resolves.toMatchObject({ id: "p1" });
    await expect(clientsApi.updateClientContact("c1", "p1", { is_primary: true })).resolves.toMatchObject({ is_primary: true });
    await expect(clientsApi.deleteClientContact("c1", "p1")).resolves.toBeUndefined();
  });
});
