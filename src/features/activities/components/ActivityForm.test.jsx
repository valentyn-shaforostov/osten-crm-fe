import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { beforeEach, expect, it, vi } from "vitest";
import { server } from "@/test/server";
import { ActivityForm } from "./ActivityForm";

vi.mock("@/features/auth/hooks/useAuth", () => ({
  useAuth: () => ({ hasPermission: () => false }),
}));

beforeEach(() => server.use(http.get("*/api/v1/activity-types", () => HttpResponse.json([]))));

function mount(activity) {
  const submit = vi.fn();
  const user = userEvent.setup();
  render(<QueryClientProvider client={new QueryClient()}>
    <ActivityForm activity={activity} onSubmit={submit} />
  </QueryClientProvider>);
  return { user, submit };
}

it("creates calendar work without project, task, description or duration", async () => {
  const { user, submit } = mount();
  await user.clear(screen.getByLabelText("Дата виконання"));
  await user.type(screen.getByLabelText("Дата виконання"), "2025-01-02");
  await user.click(screen.getByRole("button", { name: "Додати активність" }));
  expect(submit).toHaveBeenCalledExactlyOnceWith({ activity_date: "2025-01-02", is_billable: false });
});

it("changes only edited fields and preserves historical billing and absent durations", async () => {
  const { user, submit } = mount({ activity_date: "2025-01-02", historical: true, duration_seconds: null,
    is_billable: null, description: null, rounded_seconds: 1825020 });
  expect(screen.queryByLabelText("Оплачуваний час")).not.toBeInTheDocument();
  expect(screen.getByLabelText("Фактичний час (ГГ:ХХ)")).toHaveValue("");
  await user.type(screen.getByLabelText("Опис"), "Синтетичний опис");
  await user.click(screen.getByRole("button", { name: "Зберегти" }));
  expect(submit).toHaveBeenCalledExactlyOnceWith({ description: "Синтетичний опис" });
});
