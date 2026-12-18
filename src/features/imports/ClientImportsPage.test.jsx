import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, expect, it, vi } from "vitest";
import { server } from "@/test/server";
import { ClientImportsPage } from "./ClientImportsPage";
import { clientExecutePermission, clientImportsPath, clientPreparePermission } from "./model";
import { batchId, groupId, targetId } from "./fixtures";

const base = "*/api/v1/imports";
const url = `${base}/${batchId}`;
const statistics = {
  total_rows: 1, valid_rows: 1, invalid_rows: 0, unresolved_rows: 1, individual: 1, sole_proprietor: 0,
  legal_entity: 0, without_employee: 1, without_tax: 1, with_advance: 0, conflicts: 1, merge: 0, duplicate_rows: 0,
  already_imported: 0, ready_rows: 0, skipped_rows: 0, new_clients: 0, existing_clients: 0,
  needs_mapping_rows: 1, exception_rows: 1,
};
const batch = { id: batchId, status: "needs_mapping", kind: "clients", filename: "Синтетичний XLSX.xlsx", source: "test",
  created_at: "2026-12-13T10:00:00Z", statistics, revision: 4 };
const row = {
  excel_row: 2, status: "needs_mapping", source_values: { "Назва": "Синтетичний клієнт" },
  draft: { action: "review", profile: { name: "Синтетичний клієнт", client_type: "individual", tags: [] }, candidates: [targetId] },
  errors: [], warnings: [], blocking_issues: [{ code: "client_identity_conflict" }],
};
const candidate = { id: targetId, name: "Наявна картка", available: true };
const list = (items) => ({ items, page: 1, page_size: 20, total: items.length });
let permissions;
vi.mock("@/features/auth/hooks/useAuth", () => ({
  useAuth: () => ({ hasPermission: (permission) => permissions.includes(permission) }),
}));

function mount(path = "") {
  const user = userEvent.setup();
  render(<QueryClientProvider client={new QueryClient()}>
    <MemoryRouter initialEntries={[`${clientImportsPath}${path}`]}><Routes>
      <Route path={`${clientImportsPath}/:batchId?`} element={<ClientImportsPage />} />
      <Route path="/forbidden" element={<p>Доступ заборонено</p>} />
    </Routes></MemoryRouter>
  </QueryClientProvider>);
  return user;
}

beforeEach(() => {
  permissions = [clientPreparePermission, "clients.view"];
  server.use(
    http.get("*/api/v1/auth/csrf", () => HttpResponse.json({ csrf_token: "synthetic" })),
    http.get(url, () => HttpResponse.json(batch)),
    http.get(`${url}/preview`, () => HttpResponse.json(list([row]))),
    http.get(`${url}/statistics`, () => HttpResponse.json(statistics)),
    http.get(`${url}/candidates`, () => HttpResponse.json({ ...list([{ excel_row: 2, group_id: groupId, candidates: [candidate] }]), revision: 4 })),
  );
});

it("requires client visibility and the prepare permission to open staging", async () => {
  permissions = [clientExecutePermission, "clients.view"];
  mount();
  expect(await screen.findByText("Доступ заборонено")).toBeVisible();
});

it("paginates client batches separately from projects", async () => {
  const calls = [];
  server.use(http.get(base, ({ request }) => {
    const params = new URL(request.url).searchParams;
    calls.push(Object.fromEntries(params));
    return HttpResponse.json({ ...list([batch]), page: Number(params.get("page")), total: 21 });
  }));
  const user = mount();
  await screen.findAllByText(batch.filename);
  await user.click(screen.getByRole("button", { name: "Далі" }));
  await waitFor(() => expect(calls).toEqual([
    { kind: "clients", page: "1", page_size: "20" },
    { kind: "clients", page: "2", page_size: "20" },
  ]));
});

it("links a server candidate with a versioned mapping without executing", async () => {
  const mappingRequests = [];
  const execute = vi.fn();
  server.use(
    http.patch(`${url}/mappings`, async ({ request }) => {
      mappingRequests.push(await request.json());
      return HttpResponse.json({ ...batch, revision: 5 });
    }),
    http.post(`${url}/execute`, () => { execute(); return HttpResponse.json({}); }),
  );
  const user = mount(`/${batchId}`);
  await user.click((await screen.findAllByRole("button", { name: /^Деталі/ }))[0]);
  const dialog = within(screen.getByRole("dialog"));
  await user.selectOptions(await dialog.findByRole("combobox", { name: "Кандидати CRM" }), targetId);
  await user.click(dialog.getByRole("button", { name: "Зіставити з наявним клієнтом" }));
  await waitFor(() => expect(mappingRequests).toEqual([{ expected_revision: 4, changes: [{ group_id: groupId, target_id: targetId }] }]));
  expect(execute).not.toHaveBeenCalled();
  expect(screen.queryByRole("button", { name: "Виконання" })).not.toBeInTheDocument();
});

it("shows a partial result with the committed card and the failed row", async () => {
  permissions.push(clientExecutePermission, "clients.create");
  const progress = {
    batch_id: batchId, revision: 4, status: "partially_completed", total_rows: 2,
    created: 1, already_imported: 0, skipped: 0, errors: 1, remaining: 0,
    active_until: null, can_execute: false, requires_confirmation: true,
  };
  server.use(
    http.get(url, () => HttpResponse.json({ ...batch, status: "partially_completed" })),
    http.get(`${url}/progress`, () => HttpResponse.json(progress)),
    http.get(`${url}/report`, () => HttpResponse.json({ progress, ...list([
      { excel_row: 2, status: "imported", client_id: targetId, issues: [] },
      { excel_row: 3, status: "failed", error_code: "client_creation_failed", issues: [] },
    ]) })),
  );
  mount(`/${batchId}`);
  expect((await screen.findAllByRole("link", { name: "Відкрити картку клієнта" }))[0]).toHaveAttribute("href", `/clients/${targetId}`);
  expect((await screen.findAllByText("Не вдалося створити клієнта"))[0]).toBeVisible();
  expect(screen.getByRole("button", { name: "Перевірити партію" })).toBeVisible();
});
