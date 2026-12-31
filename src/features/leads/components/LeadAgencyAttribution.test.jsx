import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LeadAgencyAttribution } from "./LeadAgencyAttribution";
import * as api from "@/features/leads/api/leads.api";
vi.mock("@/features/leads/api/leads.api", () => ({ getAgencyAttribution: vi.fn(), getCatalog: vi.fn(), replaceAgencyAttribution: vi.fn() }));
const rule = { agency_id: "a", field: "utm_source", operator: "equals", pattern: "partner", priority: 10, is_active: false };
beforeEach(() => {
  vi.resetAllMocks();
  api.getAgencyAttribution.mockResolvedValue({ fallback_agency_id: "a", updated_at: "yesterday", rules: [rule] });
  api.getCatalog.mockResolvedValue({ items: [{ id: "a", name: "Agency API", is_active: true }, { id: "b", name: "Inactive API", is_active: false }], total: 2 });
  api.replaceAgencyAttribution.mockResolvedValue({});
});
async function setup() {
  const user = userEvent.setup();
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><LeadAgencyAttribution /></QueryClientProvider>);
  await screen.findByLabelText("Шаблон правила 1");
  return user;
}
describe("agency attribution editor", () => {
  it("sends disabled rules and supports cancel", async () => {
    const user = await setup();
    const pattern = screen.getByLabelText("Шаблон правила 1");
    await user.clear(pattern); await user.type(pattern, "changed");
    await user.click(screen.getByText("Скасувати зміни"));
    expect(pattern).toHaveValue("partner");
    await user.clear(pattern); await user.type(pattern, "changed");
    await user.click(screen.getByRole("button", { name: "Зберегти" }));
    await waitFor(() => expect(api.replaceAgencyAttribution).toHaveBeenCalledWith({ fallback_agency_id: "a", rules: [{ ...rule, pattern: "changed" }] }, expect.anything()));
    expect(await screen.findByText("Налаштування збережено")).toBeInTheDocument();
  });
  it("preserves edits and displays backend validation errors", async () => {
    api.replaceAgencyAttribution.mockRejectedValue({ message: "Конфігурацію змінено", fieldErrors: { priority: "Неприпустимий пріоритет" } });
    const user = await setup();
    await user.type(screen.getByLabelText("Шаблон правила 1"), " edited");
    await user.click(screen.getByRole("button", { name: "Зберегти" }));
    expect(await screen.findByText(/Конфігурацію змінено/)).toHaveTextContent("Неприпустимий пріоритет");
    expect(screen.getByLabelText("Шаблон правила 1")).toHaveValue("partner edited");
  });
  it("blocks duplicate priorities and inactive enabled agencies", async () => {
    const user = await setup();
    await user.selectOptions(screen.getByLabelText("Таргетолог правила 1"), "b");
    await user.click(screen.getByLabelText("Увімкнути правило 1"));
    await user.click(screen.getByRole("button", { name: "Додати правило" }));
    await user.clear(screen.getByLabelText("Пріоритет правила 2"));
    await user.type(screen.getByLabelText("Пріоритет правила 2"), "10");
    await user.click(screen.getByRole("button", { name: "Зберегти" }));
    expect(screen.getAllByText(/Пріоритет має бути унікальним/)).toHaveLength(2);
    expect(screen.getAllByText(/для увімкненого правила — активного/)).toHaveLength(2);
    expect(api.replaceAgencyAttribution).not.toHaveBeenCalled();
  });
});
