import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, expect, it, vi } from "vitest";
import { server } from "@/test/server";
import { activityImportsPath } from "./activityModel";
import { ActivityImportsPage } from "./ActivityImportsPage";
import { batchId, groupId, targetId } from "./fixtures";

const root = "*/api/v1/imports";
const endpoint = `${root}/${batchId}`;
const list = (items, total = items.length, page = 1) => ({ items, total, page, page_size: 20 });
const statistics = {
  total_rows: 2712, ready_rows: 1442, needs_mapping_rows: 1270, invalid_rows: 0, skipped_rows: 0,
  already_imported: 0, potential_duplicates: 5, counts: {},
  seconds: { source: { rows: 2712, actual: 20041200, rounded: 20325600 }, all: { actual: 20041200, rounded: 20325600 } },
};
const baseBatch = { id: batchId, filename: "Синтетичні активності.xlsx", kind: "activities",
  source: "legacy-crm", status: "needs_mapping", revision: 2, created_at: "2026-01-01T12:00:00Z", statistics };
const draft = { employee_active: false, activity_date: "2025-01-02", duration_seconds: 1825020,
  rounded_seconds: null, fixed_fee: true, historical_invoice: "Історичний INV-42" };
const row = { excel_row: 2, status: "ready", source_values: { "Користувач": "Тестовий співробітник" },
  draft, override: {}, warnings: [{ code: "activity_long_duration" }], errors: [], blocking_issues: [] };
const employee = { group_id: groupId, field: "employee", source_value: "Синтетичний працівник", row_count: 6,
  candidates: [{ id: targetId, name: "Тестовий співробітник", available: true, is_active: false }] };
const type = { group_id: "b".repeat(64), field: "activity_type", source_value: "Синтетична діяльність", row_count: 1142,
  candidates: [], target_id: null, create_type_id: targetId };
let permissions;
let batch;
let groups;

vi.mock("@/features/auth/hooks/useAuth", () => ({
  useAuth: () => ({ hasPermission: (permission) => permissions.includes(permission) }),
}));

function mount(id = batchId) {
  const user = userEvent.setup();
  const result = render(<QueryClientProvider client={new QueryClient()}>
    <MemoryRouter initialEntries={[id ? `${activityImportsPath}/${id}` : activityImportsPath]}><Routes>
      <Route path={`${activityImportsPath}/:batchId?`} element={<ActivityImportsPage />} />
      <Route path="/forbidden" element={<p>Доступ заборонено</p>} />
    </Routes></MemoryRouter>
  </QueryClientProvider>);
  return { user, ...result };
}

beforeEach(() => {
  permissions = ["imports.activities.prepare", "imports.activities.execute", "users.view", "clients.view", "projects.view",
    "time_entries.manage_all", "finances.company.view", "expense_categories.view", "tasks.view_all", "events.view_all"];
  batch = { ...baseBatch };
  groups = [employee, type];
  server.use(
    http.get("*/api/v1/auth/csrf", () => HttpResponse.json({ csrf_token: "synthetic" })),
    http.get(root, () => HttpResponse.json(list([batch]))),
    http.get(endpoint, () => HttpResponse.json(batch)),
    http.get(`${endpoint}/statistics`, () => HttpResponse.json(batch.statistics)),
    http.get(`${endpoint}/candidates`, () => HttpResponse.json({ ...list(groups), revision: batch.revision })),
    http.get(`${endpoint}/preview`, () => HttpResponse.json(list([row], 2712))),
  );
});

it.each([201, 200])("opens the prepared activity batch from binary upload (%s)", async (code) => {
  const payload = vi.fn();
  const prepare = vi.fn();
  server.use(
    http.post(`${root}/activities`, async ({ request }) => {
      payload([...new Uint8Array(await request.arrayBuffer())], request.headers.get("x-import-filename"),
        request.headers.get("content-type"), new URL(request.url).searchParams.get("source"));
      return HttpResponse.json(batch, { status: code });
    }),
    http.post(`${endpoint}/auto-prepare`, prepare),
  );
  const { user, container } = mount("");
  await user.click(screen.getByRole("button", { name: "Імпортувати активності" }));
  await user.upload(container.querySelector('input[type="file"]'), new File([new Uint8Array([80, 75])], batch.filename));
  await user.click(screen.getByRole("button", { name: "Завантажити XLSX" }));
  expect(await screen.findByRole("heading", { name: batch.filename })).toBeVisible();
  expect(payload).toHaveBeenCalledWith([80, 75], encodeURIComponent(batch.filename),
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "legacy-crm");
  expect(prepare).not.toHaveBeenCalled();
});

it("opens a saved batch and applies two distinct decisions to entire groups", async () => {
  const changes = [];
  server.use(
    http.patch(`${endpoint}/mappings`, async ({ request }) => {
      const body = await request.json();
      changes.push(body);
      groups = groups.map((group) => group.group_id === body.changes[0].group_id ? { ...group, target_id: targetId } : group);
      batch = { ...batch, revision: batch.revision + 1 };
      return HttpResponse.json(batch);
    }),
    http.post(`${endpoint}/auto-prepare`, async ({ request }) => {
      expect(await request.json()).toEqual({ expected_revision: 4 });
      batch = { ...batch, revision: 5 };
      return HttpResponse.json(batch);
    }),
  );
  const { user } = mount("");
  await user.click((await screen.findAllByRole("link", { name: "Відкрити" }))[0]);
  for (const group of [employee, type]) {
    const heading = await screen.findByRole("heading", { name: group.source_value });
    const card = within(heading.closest("li"));
    expect(card.getByRole("option", { name: group === employee ? /Неактивний співробітник/ : /Створити вид діяльності/ })).toBeVisible();
    await user.selectOptions(card.getByRole("combobox"), targetId);
    await user.click(card.getByRole("button", { name: "Застосувати до групи" }));
    await waitFor(() => expect(screen.queryByRole("heading", { name: group.source_value })).not.toBeInTheDocument());
  }
  expect(changes).toEqual([
    { expected_revision: 2, changes: [{ group_id: employee.group_id, target_id: targetId }] },
    { expected_revision: 3, changes: [{ group_id: type.group_id, target_id: targetId }] },
  ]);
  await user.click(screen.getByRole("button", { name: "Оновити автоматичні відповідності" }));
  await waitFor(() => expect(batch.revision).toBe(5));
  await user.selectOptions(screen.getByRole("combobox", { name: "Стан відповідності" }), "manual");
  expect(await screen.findByRole("heading", { name: type.source_value })).toBeVisible();
});

it("paginates 2712 rows on the server and renders optional fields and durations", async () => {
  const pages = [];
  server.use(http.get(`${endpoint}/preview`, ({ request }) => {
    const page = Number(new URL(request.url).searchParams.get("page"));
    pages.push(page);
    return HttpResponse.json(list([{ ...row, excel_row: page === 1 ? 2 : 22 }], 2712, page));
  }));
  const { user } = mount();
  await user.click(await screen.findByRole("button", { name: "Попередній перегляд" }));
  expect((await screen.findAllByText("506 год 57 хв")).length).toBeGreaterThan(0);
  for (const label of ["Без проєкту", "Без клієнта", "Не зазначено", "Фіксована плата", "Історичний INV-42"]) {
    expect(screen.getAllByText(label).length).toBeGreaterThan(0);
  }
  await user.click(screen.getByRole("button", { name: "Далі" }));
  await waitFor(() => expect(pages).toEqual([1, 2]));
});

it("sends the duplicate action as an override and refreshes after a revision conflict", async () => {
  const received = vi.fn();
  server.use(
    http.get(`${endpoint}/preview`, () => HttpResponse.json(list([{
      ...row, status: "needs_mapping", draft: { ...draft, occurrence: 2 }, blocking_issues: [{ code: "possible_work_duplicate" }],
    }]))),
    http.put(`${endpoint}/rows/2/override`, async ({ request }) => {
      received(await request.json());
      batch = { ...batch, revision: 3 };
      return HttpResponse.json({}, { status: 409 });
    }),
  );
  const { user } = mount();
  await user.click(await screen.findByRole("button", { name: "Потенційні дублікати" }));
  await user.click((await screen.findAllByRole("button", { name: "Деталі" }))[0]);
  await user.click(screen.getByRole("button", { name: "Зберегти окрему активність" }));
  expect(await screen.findByText(/Дані імпорту змінилися/)).toBeVisible();
  expect(received).toHaveBeenCalledTimes(1);
  expect(received).toHaveBeenCalledWith({ expected_revision: 2, override: { action: "create", match_id: null } });
});

it("checks both entry permissions and the separate execution grant", async () => {
  permissions = permissions.filter((permission) => permission !== "imports.activities.prepare");
  const initial = mount();
  expect(await screen.findByText("Доступ заборонено")).toBeVisible();
  initial.unmount();
  permissions.push("imports.activities.prepare");
  permissions = permissions.filter((permission) => permission !== "imports.activities.execute");
  batch = { ...batch, status: "ready" };
  mount();
  expect(await screen.findByRole("heading", { name: batch.filename })).toBeVisible();
  expect(screen.queryByRole("button", { name: "Підтвердити імпорт" })).not.toBeInTheDocument();
});

it("checks the returned confirmation status and reloads current mappings", async () => {
  batch = { ...batch, status: "ready" };
  const confirm = vi.fn();
  const execute = vi.fn();
  server.use(
    http.post(`${endpoint}/confirm`, async ({ request }) => {
      confirm(await request.json());
      batch = { ...batch, revision: 3, status: "needs_mapping" };
      return HttpResponse.json(batch);
    }),
    http.post(`${endpoint}/execute`, execute),
  );
  const { user } = mount();
  await user.click(await screen.findByRole("button", { name: "Підтвердити імпорт" }));
  await user.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Підтвердити імпорт" }));
  expect(await screen.findByText(/Сервер не підтвердив партію/)).toBeVisible();
  expect(confirm).toHaveBeenCalledWith({ expected_revision: 2 });
  expect(execute).not.toHaveBeenCalled();
  expect(screen.queryByRole("button", { name: "Виконати імпорт" })).not.toBeInTheDocument();
});

it("resumes a saved revision and uses backend reconciliation and activity links in the report", async () => {
  batch = { ...batch, status: "importing", revision: 7 };
  const progress = { batch_id: batchId, status: "importing", revision: 8, total_rows: 2712,
    processed: 2711, created: 2711, remaining: 1, skipped: 0, can_execute: true, errors: 0, conflicts: 0, already_imported: 0 };
  const complete = { ...progress, status: "completed", processed: 2712, remaining: 0, skipped: 1, can_execute: false };
  let progressRead = 0;
  const execution = vi.fn();
  server.use(
    http.get(`${endpoint}/progress`, () => HttpResponse.json(batch.status === "completed" ? complete : {
      ...progress, revision: ++progressRead === 1 ? 7 : 8,
    })),
    http.post(`${endpoint}/execute`, async ({ request }) => {
      execution(await request.json());
      batch = { ...batch, status: "completed", revision: 8 };
      return HttpResponse.json(complete);
    }),
    http.get(`${endpoint}/report`, () => HttpResponse.json({
      ...list([{ ...row, status: "imported", work: row.draft, entity_id: targetId }], 2712), progress: complete,
      activity_seconds: { imported: { rows: 2711, actual: 20040000, rounded: 20324160 }, skipped: { rows: 1, actual: 1200, rounded: 1440 } },
    })),
  );
  const { user } = mount();
  await screen.findByText("Оброблено 2711 із 2712 · 99%");
  await user.click(screen.getByRole("button", { name: "Продовжити імпорт" }));
  expect(await screen.findByRole("heading", { name: "Звіт імпорту" })).toBeVisible();
  expect(execution).toHaveBeenCalledExactlyOnceWith({ expected_revision: 8 });
  expect(screen.getByRole("heading", { name: "Контрольна звірка" })).toBeVisible();
  expect(screen.getAllByRole("link", { name: "Відкрити активність" })[0]).toHaveAttribute("href", `/activities/${targetId}`);
});

it("reopens a completed batch and sends an explicit expense approval with its category", async () => {
  batch = { ...baseBatch, status: "completed" };
  const expense = { ...row, status: "needs_mapping",
    source_values: { "Тип": "Витрати", "Статус витрати": "Не погоджено", "Оплачується": "150.00" } };
  const save = vi.fn();
  const progress = { status: "completed", total_rows: 1, processed: 1, created: 1 };
  server.use(
    http.get(`${endpoint}/progress`, () => HttpResponse.json(progress)),
    http.get(`${endpoint}/report`, () => HttpResponse.json({
      ...list([{ excel_row: 1, status: "imported", expense_id: targetId }]), progress,
    })),
    http.get(`${endpoint}/preview`, () => HttpResponse.json(list([expense]))),
    http.post(`${endpoint}/auto-prepare`, async ({ request }) => {
      expect(await request.json()).toEqual({ expected_revision: 2 });
      batch = { ...batch, status: "needs_mapping", revision: 3 };
      return HttpResponse.json(batch);
    }),
    http.put(`${endpoint}/rows/2/override`, async ({ request }) => {
      save(await request.json());
      batch = { ...batch, revision: 4 };
      return HttpResponse.json(batch);
    }),
  );
  const { user } = mount();
  expect((await screen.findAllByRole("link", { name: "До витрат" }))[0]).toHaveAttribute("href", "/finances/expenses");
  await user.click(await screen.findByRole("button", { name: "Підготувати решту рядків" }));
  await user.click((await screen.findAllByRole("button", { name: "Деталі" }))[0]);
  const dialog = screen.getByRole("dialog");
  await user.type(within(dialog).getByRole("textbox", { name: "Категорія витрат" }), targetId);
  await user.click(within(dialog).getByRole("checkbox", { name: "Погодити імпорт цієї витрати" }));
  await user.click(within(dialog).getByRole("button", { name: "Зберегти коригування" }));
  await waitFor(() => expect(save).toHaveBeenCalledWith({
    expected_revision: 3, override: { approve_expense: true, expense_category_id: targetId },
  }));
});

it("approves only historical expenses with no other blockers and preserves overrides", async () => {
  const approval = { code: "historical_expense_requires_approval" };
  const expense = { ...row, status: "needs_mapping", source_values: { "Тип": "Витрати" },
    blocking_issues: [approval], override: { expense_category_id: targetId } };
  const save = vi.fn();
  server.use(
    http.get(`${endpoint}/preview`, () => HttpResponse.json(list([
      expense, { ...expense, excel_row: 3, override: {} },
      { ...expense, excel_row: 4, blocking_issues: [approval, { code: "missing_client" }] },
    ]))),
    http.put(`${endpoint}/rows/:row/override`, async ({ request, params }) => {
      save(params.row, await request.json());
      batch = { ...batch, revision: batch.revision + 1 };
      return HttpResponse.json(batch);
    }),
  );
  const { user } = mount();
  await user.click(await screen.findByRole("button", { name: "Погодити історичні витрати" }));
  expect(save).not.toHaveBeenCalled();
  await user.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Погодити витрати" }));
  await screen.findByRole("heading", { name: "Попередній перегляд" });
  expect(save.mock.calls).toEqual([
    ["2", { expected_revision: 2, override: { expense_category_id: targetId, approve_expense: true } }],
    ["3", { expected_revision: 3, override: { approve_expense: true } }],
  ]);
});
