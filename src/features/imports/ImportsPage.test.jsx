import { beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { server } from "@/test/server";
import { allowedSettingsSections } from "@/features/settings/components/settingsSections";
import { ImportsPage } from "./ImportsPage";
import { xlsxType } from "./api";
import { batch, batchId, completed, confirmed, group, groupId, outcome, preparedRow, projectId, row, statistics, targetId } from "./fixtures";
import { executePermission, preparePermission } from "./model";

let permissions;
vi.mock("@/features/auth/hooks/useAuth", () => ({ useAuth: () => ({ hasPermission: (permission) => permissions.includes(permission) }) }));
const base = "*/api/v1/imports";
const url = `${base}/${batchId}`;
const list = (items, total = items.length, page = 1) => ({ items, total, page, page_size: 20 });
const csrf = http.get("*/api/v1/auth/csrf", () => HttpResponse.json({ csrf_token: "synthetic-csrf" }));
const button = (name) => screen.getByRole("button", { name });

function mount(tail = "") {
  const user = userEvent.setup();
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <MemoryRouter initialEntries={[`/settings/imports${tail}`]}><Routes>
      <Route path="/settings/imports/:batchId?" element={<ImportsPage />} />
      <Route path="/forbidden" element={<p>Доступ заборонено</p>} />
    </Routes></MemoryRouter>
  </QueryClientProvider>);
  return user;
}

beforeEach(() => {
  permissions = [preparePermission, executePermission, "projects.view", "projects.create", "clients.create"];
  server.use(csrf,
    http.get(base, () => HttpResponse.json(list([]))),
    http.get("*/api/v1/project-practices", () => HttpResponse.json(list([]))),
    http.get("*/api/v1/project-practice-tags", () => HttpResponse.json(list([]))),
    http.get(`*/api/v1/projects/${projectId}`, () => HttpResponse.json({ id: projectId, status: "completed" })),
    http.get(url, () => HttpResponse.json(batch)),
    http.get(`${url}/statistics`, () => HttpResponse.json(statistics)),
    http.get(`${url}/progress`, () => HttpResponse.json({ ...confirmed, status: "needs_mapping", can_execute: false, requires_confirmation: true })),
    http.get(`${url}/preview`, ({ request }) => {
      const params = new URL(request.url).searchParams;
      const page = Number(params.get("page"));
      if (Number(params.get("page_size")) === 100) return HttpResponse.json(list([row]));
      return HttpResponse.json(params.get("status") === "already_imported" ? list([])
        : list([page === 1 ? row : { ...row, excel_row: 22, draft: { ...row.draft, name: "Проєкт зі сторінки 2" } }], 25, page));
    }),
    http.get(`${url}/candidates`, () => HttpResponse.json({ ...list([group]), revision: 0 })),
  );
});

describe("Майстер імпорту", () => {
  it.each([201, 200])("uploads the binary workbook and opens the batch for HTTP %s", async (status) => {
    server.use(http.post(`${base}/projects`, async ({ request }) => {
      expect(new URL(request.url).searchParams.get("source")).toBe("legacy-crm");
      expect(request.headers.get("x-import-filename")).toBe(encodeURIComponent("Проєкти.xlsx"));
      expect(request.headers.get("x-csrf-token")).toBe("synthetic-csrf");
      expect(request.headers.get("content-type")).toBe(xlsxType);
      expect([...new Uint8Array(await request.arrayBuffer())]).toEqual([80, 75, 3, 4]);
      return HttpResponse.json(batch, { status });
    }));
    const user = mount();
    await user.click(button("Імпортувати проєкти"));
    const bytes = new Uint8Array([80, 75, 3, 4]);
    const workbook = new File([bytes], "Проєкти.xlsx", { type: xlsxType });
    workbook.arrayBuffer = async () => bytes.buffer;
    fireEvent.drop(screen.getByText("Перетягніть книгу Excel сюди").parentElement, {
      dataTransfer: { files: [workbook] },
    });
    await user.click(button("Завантажити XLSX"));
    expect(await screen.findByText(status === 200 ? "Цю книгу вже завантажено. Відкрито наявну партію." : /Книгу завантажено. Сервер виконав/)).toBeVisible();
  });

  it("renders preview, highlights a negative advance and requests the next server page", async () => {
    const user = mount(`/${batchId}`);
    expect((await screen.findAllByText("Навчальний проєкт")).length).toBeGreaterThan(0);
    await user.click((await screen.findAllByRole("button", { name: "Деталі" }))[0]);
    expect(screen.getByText(/21\s300,00 UAH/)).toHaveClass("text-danger");
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Закрити" }));
    await user.click(button("Далі"));
    expect((await screen.findAllByText("Проєкт зі сторінки 2")).length).toBeGreaterThan(0);
  });

  it("retains group edits on stale revision and only resubmits on operator request", async () => {
    let revision = 0;
    const bodies = [];
    server.use(
      http.get(url, () => HttpResponse.json({ ...batch, revision })),
      http.get(`${url}/candidates`, () => HttpResponse.json({ ...list([group]), revision })),
      http.patch(`${url}/mappings`, async ({ request }) => {
        bodies.push(await request.json());
        if (bodies.length === 1) {
          revision = 1;
          return HttpResponse.json({ detail: "The import batch changed. Reload it before submitting edits." }, { status: 409 });
        }
        return HttpResponse.json({ ...batch, revision: 2 });
      }),
    );
    const user = mount(`/${batchId}?step=mappings`);
    const select = await screen.findByRole("combobox", { name: "Зіставлення · ТОВ «Приклад»" });
    await user.selectOptions(select, targetId);
    await user.click(button("Застосувати зіставлення"));
    expect(await screen.findByText(/Дані партії змінено в іншій вкладці/)).toBeVisible();
    await waitFor(() => expect(button("Перевірено, підготувати зміни повторно")).toBeEnabled());
    expect(screen.getByRole("combobox", { name: "Зіставлення · ТОВ «Приклад»" })).toHaveValue(targetId);
    expect(bodies).toHaveLength(1);
    await user.click(button("Перевірено, підготувати зміни повторно"));
    await user.click(button("Застосувати зіставлення"));
    await screen.findByText("Зміни збережено.");
    expect(bodies).toEqual([0, 1].map((expected_revision) => ({ expected_revision, changes: [{ group_id: groupId, target_id: targetId }] })));
  });

  it("sends a sparse override with the physical row and explicit empty stage", async () => {
    const write = vi.fn();
    server.use(http.put(`${url}/rows/2/override`, async ({ request }) => {
      write(await request.json());
      return HttpResponse.json({ ...batch, revision: 1 });
    }));
    const user = mount(`/${batchId}`);
    await user.click((await screen.findAllByRole("button", { name: "Деталі" }))[0]);
    await user.click(button("Редагувати"));
    await user.selectOptions(screen.getByLabelText("Стадія"), "");
    await user.click(button("Зберегти рядок"));
    await waitFor(() => expect(write).toHaveBeenCalledWith({ expected_revision: 0, override: { stage_id: null } }));
  });

  it("rebases a sparse override without overwriting fields changed in another tab", async () => {
    let revision = 0;
    const bodies = [];
    server.use(
      http.get(url, () => HttpResponse.json({ ...batch, revision, statistics: { ...statistics, total_rows: 1 } })),
      http.get(`${url}/preview`, () => HttpResponse.json(list([
        { ...row, override: revision ? { manager_id: targetId } : {} },
      ]))),
      http.put(`${url}/rows/2/override`, async ({ request }) => {
        bodies.push(await request.json());
        if (revision === 0) {
          revision = 1;
          return HttpResponse.json({ detail: "The import batch changed. Reload it before submitting edits." }, { status: 409 });
        }
        return HttpResponse.json({ ...batch, revision: 2 });
      }),
    );
    const user = mount(`/${batchId}`);
    await user.click((await screen.findAllByRole("button", { name: "Деталі" }))[0]);
    await user.click(button("Редагувати"));
    await user.selectOptions(screen.getByLabelText("Стадія"), "");
    await user.click(button("Зберегти рядок"));
    await screen.findByText(/Дані партії змінено в іншій вкладці/);
    await waitFor(() => expect(button("Перевірено, підготувати зміни повторно")).toBeEnabled());
    expect(button("Зберегти рядок")).toBeDisabled();
    await user.click(button("Перевірено, підготувати зміни повторно"));
    await user.click(button("Зберегти рядок"));
    await screen.findByText("Зміни збережено.");
    expect(bodies).toEqual([
      { expected_revision: 0, override: { stage_id: null } },
      { expected_revision: 1, override: { manager_id: targetId, stage_id: null } },
    ]);
  });

  it("saves explicit rules with the declared billable enum", async () => {
    const write = vi.fn();
    server.use(http.put(`${url}/rules`, async ({ request }) => {
      write(await request.json());
      return HttpResponse.json(batch);
    }));
    const user = mount(`/${batchId}?step=rules`);
    await user.selectOptions(await screen.findByLabelText("Оплачуваність"), "individual");
    await user.click(button("Зберегти параметри"));
    await waitFor(() => expect(write).toHaveBeenCalledWith({ expected_revision: 0, rules: {
      confirm_start_date: true, initiator_from_manager: true, billable_policy: "individual",
    } }));
  });

  it("opens ready confirmation directly and never executes when revalidation changes the draft", async () => {
    let current = { ...batch, status: "ready" };
    const write = vi.fn();
    const execute = vi.fn();
    server.use(
      http.get(url, () => HttpResponse.json(current)),
      http.get(`${url}/progress`, () => HttpResponse.json({ ...confirmed, revision: current.revision, status: current.status, can_execute: false })),
      http.post(`${url}/confirm`, async ({ request }) => {
        write(await request.json());
        current = { ...batch, revision: 1 };
        return HttpResponse.json(current);
      }),
      http.post(`${url}/execute`, () => { execute(); return HttpResponse.json(completed); }),
    );
    const user = mount(`/${batchId}`);
    await user.click(await screen.findByRole("button", { name: "До підтвердження" }));
    await user.click(button("Підтвердити та імпортувати"));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Підтвердити та імпортувати" }));
    expect(await screen.findByText(/Партія потребує виправлень/)).toBeVisible();
    expect(write).toHaveBeenCalledWith({ expected_revision: 0 });
    expect(execute).not.toHaveBeenCalled();
    expect(await screen.findByRole("button", { name: "Потребують уточнення" })).toHaveAttribute("aria-pressed", "true");
  });

  it("recalculates an existing batch without uploading, preserving backend overrides", async () => {
    let current = batch;
    const calls = [];
    server.use(
      http.get(url, () => HttpResponse.json(current)),
      http.get(`${url}/progress`, () => HttpResponse.json({ ...confirmed, revision: current.revision, status: current.status })),
      http.get(`${url}/preview`, () => HttpResponse.json(list(current.revision ? [preparedRow] : [row]))),
      http.post(`${url}/auto-prepare`, async ({ request }) => {
        calls.push(await request.json());
        expect(request.headers.get("x-csrf-token")).toBe("synthetic-csrf");
        current = { ...batch, revision: 1, status: "ready" };
        return HttpResponse.json(current);
      }),
    );
    const user = mount(`/${batchId}`);
    await user.click(await screen.findByRole("button", { name: "Повторно підготувати дані" }));
    expect(await screen.findByText("Автоматичне зіставлення оновлено.")).toBeVisible();
    expect(calls).toEqual([{ expected_revision: 0 }]);
    await user.click((await screen.findAllByRole("button", { name: "Деталі" }))[0]);
    const details = within(screen.getByRole("dialog"));
    expect(details.getAllByText("Призначено автоматично").length).toBeGreaterThan(0);
    expect(details.getByText("Практику зіставлено автоматично")).toBeVisible();
    expect(details.getByText("Теги зіставлено автоматично")).toBeVisible();
    expect(details.getAllByText("ТОВ «Приклад»").some((element) => !element.closest("details"))).toBe(true);
  });

  it("clears only the selected tag group and preserves other row overrides across revisions", async () => {
    let revision = 0;
    const writes = [];
    const tag = { ...group, field: "tag", source_value: row.source_values["Теги"], source_practice: "Консалтинг", row_count: 2 };
    const affected = { ...row, blocking_issues: [{ code: "tag_unmatched", column: "Теги" }] };
    server.use(
      http.get(url, () => HttpResponse.json({ ...batch, revision })),
      http.get(`${url}/preview`, () => HttpResponse.json(list([
        { ...affected, override: { stage_id: null } },
        { ...affected, excel_row: 3, override: { initiator_id: null } },
        { ...affected, excel_row: 4, source_values: { ...row.source_values, "Практика": "Інша практика" } },
      ].map((item) => item.excel_row <= revision + 1 ? { ...item, status: "ready", blocking_issues: [] } : item)))),
      http.get(`${url}/candidates`, () => HttpResponse.json({ ...list([tag]), revision })),
      http.put(`${url}/rows/:row/override`, async ({ request, params }) => {
        writes.push([params.row, await request.json()]);
        revision += 1;
        return HttpResponse.json({ ...batch, revision });
      }),
    );
    const user = mount(`/${batchId}?step=tags`);
    await user.click(await screen.findByRole("button", { name: "Імпортувати без тегу" }));
    await screen.findByText("Зміни збережено.");
    expect(writes).toEqual([
      ["2", { expected_revision: 0, override: { stage_id: null, tag_ids: [] } }],
      ["3", { expected_revision: 1, override: { initiator_id: null, tag_ids: [] } }],
    ]);
  });

  it("confirms and executes one after another using the new server revision", async () => {
    let current = { ...batch, status: "ready" };
    let progress = { ...confirmed, revision: 0, status: "ready", can_execute: false, requires_confirmation: true };
    const calls = [];
    server.use(
      http.get(url, () => HttpResponse.json(current)),
      http.get(`${url}/progress`, () => HttpResponse.json(progress)),
      http.post(`${url}/confirm`, async ({ request }) => {
        calls.push(["confirm", await request.json()]);
        current = { ...current, revision: 1, status: "confirmed", confirmed_at: "2026-12-01T10:00:00Z" };
        progress = confirmed;
        return HttpResponse.json(current);
      }),
      http.post(`${url}/execute`, async ({ request }) => {
        calls.push(["execute", await request.json()]);
        progress = completed;
        return HttpResponse.json(progress);
      }),
      http.get(`${url}/report`, () => HttpResponse.json({ ...list([outcome]), progress })),
    );
    const user = mount(`/${batchId}?step=confirm`);
    await user.click(await screen.findByRole("button", { name: "Підтвердити та імпортувати" }));
    const dialog = within(screen.getByRole("dialog"));
    expect(dialog.queryByText("Буде створено нових клієнтів")).not.toBeInTheDocument();
    expect(calls).toEqual([]);
    await user.click(dialog.getByRole("button", { name: "Підтвердити та імпортувати" }));
    expect((await screen.findAllByRole("link", { name: "Відкрити проєкт" }))[0]).toBeVisible();
    expect(calls).toEqual([["confirm", { expected_revision: 0 }], ["execute", { expected_revision: 1 }]]);
  });

  it("offers review after a stale automatic refresh and never retries it silently", async () => {
    let revision = 0;
    const revisions = [];
    server.use(
      http.get(url, () => HttpResponse.json({ ...batch, revision })),
      http.post(`${url}/auto-prepare`, async ({ request }) => {
        revisions.push((await request.json()).expected_revision);
        if (revision === 0) {
          revision = 1;
          return HttpResponse.json({ detail: "The import batch changed. Reload it before submitting edits." }, { status: 409 });
        }
        return HttpResponse.json({ ...batch, revision });
      }),
    );
    const user = mount(`/${batchId}`);
    await user.click(await screen.findByRole("button", { name: "Повторно підготувати дані" }));
    await screen.findByText(/Дані партії змінено в іншій вкладці/);
    await waitFor(() => expect(button("Перевірено, підготувати зміни повторно")).toBeEnabled());
    expect(revisions).toEqual([0]);
    await user.click(button("Перевірено, підготувати зміни повторно"));
    await user.click(button("Повторно підготувати дані"));
    expect(await screen.findByText("Автоматичне зіставлення оновлено.")).toBeVisible();
    expect(revisions).toEqual([0, 1]);
  });

  it("requires project creation permission but no client creation permission", async () => {
    permissions = [preparePermission, executePermission, "projects.create"];
    server.use(http.get(`${url}/progress`, () => HttpResponse.json(confirmed)));
    mount(`/${batchId}?step=progress`);
    expect(await screen.findByRole("button", { name: "Розпочати імпорт" })).toBeEnabled();
  });

  it("runs execute only after user confirmation and opens the report with a project link", async () => {
    let progress = confirmed;
    server.use(
      http.get(`${url}/progress`, () => HttpResponse.json(progress)),
      http.post(`${url}/execute`, async ({ request }) => {
        expect(await request.json()).toEqual({ expected_revision: 1 });
        progress = completed;
        return HttpResponse.json(progress);
      }),
      http.get(`${url}/report`, ({ request }) => HttpResponse.json({
        ...list(new URL(request.url).searchParams.get("status") ? [] : [outcome]), progress,
      })),
    );
    const user = mount(`/${batchId}?step=progress`);
    await user.click(await screen.findByRole("button", { name: "Розпочати імпорт" }));
    await user.click(button("Виконати"));
    expect((await screen.findAllByRole("link", { name: "Відкрити проєкт" }))[0]).toHaveAttribute("href", `/projects/${outcome.project_id}`);
    expect((await screen.findAllByText(row.draft.name))[0]).toBeVisible();
  });

  it("restricts navigation without import permissions", async () => {
    expect(allowedSettingsSections(() => false)).toHaveLength(0);
    permissions = [];
    mount();
    expect(await screen.findByText("Доступ заборонено")).toBeVisible();
    permissions = [executePermission];
    expect(allowedSettingsSections((permission) => permissions.includes(permission)).map(({ label }) => label)).toEqual(["Імпорт даних"]);
  });

  it("allows opening a known batch for execute-only users and localizes HTTP 403", async () => {
    permissions = [executePermission];
    server.use(http.get(`${url}/progress`, () => HttpResponse.json({}, { status: 403 })));
    const user = mount();
    expect(screen.queryByRole("button", { name: "Імпортувати проєкти" })).not.toBeInTheDocument();
    await user.type(screen.getByLabelText("ID партії"), batchId);
    await user.click(button("Продовжити"));
    expect(await screen.findByText("У вас немає дозволу на цю дію.")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Зіставлення" })).not.toBeInTheDocument();
  });
});
