import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { apiClient, clearCsrfToken, ensureCsrfToken, getCsrfToken, normalizeApiError } from "@/api/client";
import { server } from "@/test/server";

describe("CSRF client", () => {
  it("fetches a token and adds it to changing requests", async () => {
    let receivedToken;
    server.use(
      http.get("*/api/v1/auth/csrf", () => HttpResponse.json({ csrf_token: "csrf-123" })),
      http.post("*/api/v1/items", ({ request }) => {
        receivedToken = request.headers.get("x-csrf-token");
        return HttpResponse.json({ ok: true });
      }),
    );
    expect(await ensureCsrfToken()).toBe("csrf-123");
    await apiClient.post("/items", { name: "Case" });
    expect(receivedToken).toBe("csrf-123");
  });

  it("clears the in-memory token", async () => {
    server.use(http.get("*/api/v1/auth/csrf", () => HttpResponse.json({ token: "csrf" })));
    await ensureCsrfToken();
    clearCsrfToken();
    expect(getCsrfToken()).toBeNull();
  });

  it("refreshes once and retries after an identified CSRF 403", async () => {
    let csrfCalls = 0;
    let mutationCalls = 0;
    server.use(
      http.get("*/api/v1/auth/csrf", () => {
        csrfCalls += 1;
        return HttpResponse.json({ token: `csrf-${csrfCalls}` });
      }),
      http.post("*/api/v1/items", ({ request }) => {
        mutationCalls += 1;
        if (request.headers.get("x-csrf-token") === "csrf-1") {
          return HttpResponse.json({ code: "csrf_invalid", detail: "Invalid CSRF token" }, { status: 403 });
        }
        return HttpResponse.json({ ok: true });
      }),
    );
    await ensureCsrfToken();
    const response = await apiClient.post("/items", {});
    expect(response.data.ok).toBe(true);
    expect(csrfCalls).toBe(2);
    expect(mutationCalls).toBe(2);
    expect(getCsrfToken()).toBe("csrf-2");
  });
});

describe("API error normalization", () => {
  it("normalizes password reasons and FastAPI errors with location", () => {
    const reasonError = normalizeApiError({ response: { status: 400, data: { reason: "invalid_length" } } });
    expect(reasonError.code).toBe("invalid_length");

    const validationError = normalizeApiError({
      response: {
        status: 422,
        data: { errors: [
          { type: "too_short", location: ["body", "new_password"] },
          { type: "missing", location: ["body", "current_password"] },
        ] },
      },
    });
    expect(validationError.fieldErrors).toEqual({
      new_password: "Значення занадто коротке",
      current_password: "Обов’язкове поле",
    });
  });
});
