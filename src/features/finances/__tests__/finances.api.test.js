import { beforeEach, expect, it, vi } from "vitest";
vi.mock("@/api/client", () => ({
  apiClient: { get: vi.fn(), post: vi.fn(), patch: vi.fn() },
}));
import { apiClient } from "@/api/client";
import { paymentsApi, expensesApi, financesApi } from "../api/finances.api";
beforeEach(() => {
  vi.clearAllMocks();
  for (const method of ["get", "post", "patch"])
    apiClient[method].mockResolvedValue({ data: {} });
});
it("sends exact decimal strings, caller key and version in body", async () => {
  await paymentsApi.create({ amount: "25000.00", currency: "UAH" }, "stable");
  expect(apiClient.post).toHaveBeenCalledWith(
    "/payments",
    { amount: "25000.00", currency: "UAH" },
    { headers: { "Idempotency-Key": "stable" } },
  );
  await expensesApi.update("id", { amount: "1.01", version: 4 });
  expect(apiClient.patch).toHaveBeenCalledWith("/expenses/id", {
    amount: "1.01",
    version: 4,
  });
});
it("whitelists server pagination and sorting and omits unrelated fields", async () => {
  await paymentsApi.list({
    page: 2,
    page_size: 25,
    sort_by: "amount",
    scope: "company",
    currency: "",
  });
  expect(apiClient.get).toHaveBeenCalledWith("/payments", {
    params: { page: 2, page_size: 25, sort_by: "amount" },
    signal: undefined,
  });
  await financesApi.project("p", { date_from: "2026-11-01", page: 2 });
  expect(apiClient.get).toHaveBeenLastCalledWith("/finances/projects/p", {
    params: { date_from: "2026-11-01" },
    signal: undefined,
  });
});
it("requires idempotency key and nonempty void reason", async () => {
  await expect(expensesApi.create({})).rejects.toThrow();
  await expect(paymentsApi.void("id", " ")).rejects.toThrow();
  expect(apiClient.post).not.toHaveBeenCalled();
  await paymentsApi.void("id", " помилка ");
  expect(apiClient.post).toHaveBeenCalledWith("/payments/id/void", {
    reason: "помилка",
  });
});
it("retains category aggregation scope and dates without confusing it with an expense detail", async () => {
  await financesApi.byCategory({
    scope: "project",
    project_id: "project",
    currency: "UAH",
    date_from: "2026-11-01",
  });
  expect(apiClient.get).toHaveBeenCalledWith("/finances/expenses/by-category", {
    params: {
      scope: "project",
      project_id: "project",
      currency: "UAH",
      date_from: "2026-11-01",
    },
    signal: undefined,
  });
});
