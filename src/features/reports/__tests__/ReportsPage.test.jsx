import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { http, HttpResponse } from "msw";
import { apiClient } from "@/api/client";
import { server } from "@/test/server";
import { renderWithQuery } from "@/test/test-utils";
import { ReportsPage } from "../pages/ReportsPage";
import { installReportCacheGuard } from "../utils/reportCache";
import { reportScope } from "../utils/reportFilters";
import {
  authUser,
  clientId,
  employee,
  entries,
  entry,
  permissions,
  projectId,
  rangeQuery,
  reports,
  userId,
} from "./fixtures";
let calls;
let currentUser;
beforeEach(() => {
  calls = [];
  currentUser = structuredClone(authUser);
  server.use(
    http.get("*/auth/me", () => HttpResponse.json(currentUser)),
    http.get("*/auth/csrf", () => HttpResponse.json({ csrf_token: "test" })),
    http.get("*/event-types", () => HttpResponse.json([])),
    http.get("*/lead-stages", () =>
      HttpResponse.json([
        { id: projectId, code: "new", name: "Нове звернення" },
      ]),
    ),
    http.get("*/reports/*", ({ request }) => {
      const path = new URL(request.url).pathname.split("/reports/")[1];
      calls.push({
        path,
        params: Object.fromEntries(new URL(request.url).searchParams),
      });
      return HttpResponse.json(reports[path]);
    }),
  );
});
function renderReports(
  path = `/reports/time?${rangeQuery}`,
  granted = permissions,
) {
  currentUser.permissions = granted;
  const router = createMemoryRouter(
    [
      { path: "/reports", element: <ReportsPage /> },
      { path: "/reports/:reportType", element: <ReportsPage /> },
      { path: "/reports/:reportType/:reportId", element: <ReportsPage /> },
      { path: "/forbidden", element: <p>Немає доступу</p> },
      { path: "/events/:id", element: <p>Картка події</p> },
      { path: "/leads/:id", element: <p>Картка звернення</p> },
    ],
    { initialEntries: [path] },
  );
  const view = renderWithQuery(<RouterProvider router={router} />);
  installReportCacheGuard(view.client);
  return { ...view, router };
}
function openFilters() {
  const button = screen.getByRole("button", { name: /^Фільтри/ });
  if (button.getAttribute("aria-expanded") !== "true") fireEvent.click(button);
}
it("opens the first allowed report, hides inaccessible tabs and does not fetch six reports", async () => {
  const { router } = renderReports(`/reports?${rangeQuery}`, [
    "reports.finances.view",
  ]);
  await screen.findByText("INV-1");
  expect(router.state.location.pathname).toBe("/reports/finances");
  expect(
    screen.queryByRole("link", { name: "Робочий час" }),
  ).not.toBeInTheDocument();
  expect(calls.map((x) => x.path)).toEqual(["finances"]);
});
it.each([[[]], [["reports.time.view_own"]], [["reports.leads.view"]]])(
  "rejects forbidden direct links with permissions %j",
  async (granted) => {
    renderReports(`/reports/leads?${rangeQuery}`, granted);
    await screen.findByText("Немає доступу");
    expect(calls).toEqual([]);
  },
);
it("shows backend summary and exact backend totals instead of adding rounded rows", async () => {
  renderReports();
  await screen.findByText("Докладні записи часу");
  expect(screen.getByText("Усього: 3,00 год")).toBeInTheDocument();
  expect(screen.queryByText("Усього: 2,00 год")).not.toBeInTheDocument();
  expect(screen.getAllByText("17.11.2026 10:00")).toHaveLength(2);
  expect(screen.getAllByText("17.11.2026 11:00")).toHaveLength(2);
  expect(screen.getAllByText("Позовна заява")).toHaveLength(2);
  expect(calls.map((x) => x.path)).toEqual(
    expect.arrayContaining(["time", "time/entries"]),
  );
  expect(calls).toHaveLength(2);
});
it("supports nullable task and activity and never displays internal entry UUID", async () => {
  server.use(
    http.get("*/reports/time/entries", () =>
      HttpResponse.json({ ...entries, items: [{ ...entry, activity: null }] }),
    ),
  );
  renderReports();
  await screen.findByText("Докладні записи часу");
  const table = screen.getByRole("region", { name: "Докладні записи часу" });
  expect(within(table).getAllByText("—")).toHaveLength(2);
  expect(table.textContent).not.toContain(entry.time_entry_id);
});
it("keeps period through tabs and Back/Forward, resets filters for each report", async () => {
  const { router } = renderReports(
    `/reports/time?${rangeQuery}&user_id=${userId}&page=3`,
  );
  await screen.findByText("Докладні записи часу");
  fireEvent.click(screen.getByRole("link", { name: "Події" }));
  await screen.findByText("Події за період");
  expect(router.state.location.search).toContain("2026-11-01");
  expect(router.state.location.search).not.toContain("user_id");
  expect(router.state.location.search).not.toContain("page=");
  await act(() => router.navigate(-1));
  await screen.findByText("Докладні записи часу");
  expect(router.state.location.search).toContain("page=3");
  await act(() => router.navigate(1));
  await screen.findByText("Події за період");
});
it("uses server pagination and sorting, resetting page when a filter changes", async () => {
  const { router } = renderReports();
  await screen.findByText("Докладні записи часу");
  fireEvent.click(screen.getByRole("button", { name: "Далі" }));
  await waitFor(() => expect(calls.at(-1).params.page).toBe("2"));
  openFilters();
  fireEvent.change(
    screen.getByRole("combobox", { name: "Оплачуваність проєкту" }),
    { target: { value: "false" } },
  );
  await waitFor(() => expect(calls.at(-1).params.billable).toBe("false"));
  expect(router.state.location.search).toContain("page=1");
  fireEvent.click(screen.getByRole("button", { name: /Тривалість, год/ }));
  await waitFor(() =>
    expect(calls.at(-1).params.sort_by).toBe("duration_seconds"),
  );
  expect(
    calls
      .filter((x) => x.path === "time")
      .every((x) => !("page" in x.params) && !("sort_by" in x.params)),
  ).toBe(true);
});
it("drills into employee, project and activity filters in the shared time entries report", async () => {
  const { router } = renderReports();
  await screen.findByText("Докладні записи часу");
  fireEvent.click(screen.getByRole("button", { name: "Олена Коваль" }));
  await waitFor(() =>
    expect(router.state.location.search).toContain(`user_id=${userId}`),
  );
  await screen.findByText("Докладні записи часу");
  fireEvent.click(screen.getByRole("button", { name: "Судовий супровід" }));
  await waitFor(() =>
    expect(router.state.location.search).toContain(`project_id=${projectId}`),
  );
  await screen.findByText("Докладні записи часу");
  fireEvent.click(
    screen.getAllByRole("button", { name: "Підготовка документів" })[0],
  );
  await waitFor(() =>
    expect(calls.at(-1).params.activity_id).toBe(entry.activity.id),
  );
});
it("blocks invalid periods without loading data and supports date presets", async () => {
  const { router } = renderReports(
    "/reports/time?date_from=2026-01-01&date_to=2027-02-01",
  );
  await screen.findByText("Період звіту не може перевищувати 366 днів");
  expect(calls).toEqual([]);
  fireEvent.change(screen.getByLabelText("Період"), {
    target: { value: "today" },
  });
  await screen.findByText("Докладні записи часу");
  expect(router.state.location.search).toContain("page=1");
  const before = calls.length;
  fireEvent.change(screen.getByLabelText("Період з"), {
    target: { value: "" },
  });
  await screen.findByText("Вкажіть коректні початкову та кінцеву дати");
  expect(calls).toHaveLength(before);
});
it("hides foreign employee filter for own time and rejects tampered own-time URLs", async () => {
  const { router } = renderReports(`/reports/time?${rangeQuery}`, [
    "reports.time.view_own",
    "users.view",
  ]);
  await screen.findByText("Мій робочий час");
  expect(
    screen.queryByRole("combobox", { name: "Співробітник" }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Експорт" }),
  ).not.toBeInTheDocument();
  await act(() =>
    router.navigate(`/reports/time?${rangeQuery}&user_id=${projectId}`),
  );
  await screen.findByText("Немає доступу");
});
it.each(["employees", "projects", "events", "leads", "finances"])(
  "renders the actual %s contract",
  async (type) => {
    renderReports(
      `/reports/${type}?${rangeQuery}`,
      type === "events" ? [...permissions, "events.view"] : permissions,
    );
    await waitFor(() =>
      expect(screen.getAllByRole("table").length).toBeGreaterThan(0),
    );
    if (type === "employees") {
      expect(screen.getByText("150,01 %")).toBeInTheDocument();
      expect(screen.getByRole("progressbar")).toHaveAttribute("value", "100");
    }
    if (type === "events") {
      expect(
        screen.getByText("Кількість операцій переносу"),
      ).toBeInTheDocument();
      expect(screen.getAllByText("3").length).toBeGreaterThan(0);
      fireEvent.click(screen.getByRole("link", { name: "Судове засідання" }));
      await screen.findByText("Картка події");
    }
    if (type === "leads") {
      expect(screen.getByText("33,33 %")).toBeInTheDocument();
      expect(screen.getByText(/Частка звернень/)).toBeInTheDocument();
      await screen.findAllByText("Нове звернення");
    }
    if (type === "finances") {
      expect(screen.getByText("Валюта: UAH")).toBeInTheDocument();
      expect(screen.getByText("Валюта: USD")).toBeInTheDocument();
    }
  },
);
it("shows client and project names for finance rows using their IDs", async () => {
  server.use(
    http.get(`*/clients/${clientId}`, () => HttpResponse.json({ id: clientId, name: "Клієнт А" })),
    http.get(`*/projects/${projectId}`, () => HttpResponse.json({ id: projectId, name: "Судовий супровід" })),
  );
  renderReports(`/reports/finances?${rangeQuery}`, ["reports.finances.view", "clients.view", "projects.view"]);
  expect(await screen.findByRole("link", { name: "Клієнт А" })).toHaveAttribute("href", `/clients/${clientId}`);
  expect(await screen.findByRole("link", { name: "Судовий супровід" })).toHaveAttribute("href", `/projects/${projectId}`);
});

it.each([null, "0.00"])(
  "shows an undefined or zero employee plan without frontend division: %j",
  async (target) => {
    server.use(
      http.get("*/reports/employees", () =>
        HttpResponse.json({
          items: [
            {
              ...employee,
              time: {
                ...employee.time,
                target_hours: target,
                completion_percent: null,
              },
            },
          ],
          total: 1,
          page: 1,
          page_size: 25,
        }),
      ),
    );
    renderReports(`/reports/employees?${rangeQuery}`);
    await screen.findAllByText("План не визначено");
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  },
);
it.each(["employees", "projects"])(
  "supports direct %s details and the shared entries link",
  async (type) => {
    const id = type === "employees" ? userId : projectId;
    const { router } = renderReports(`/reports/${type}/${id}?${rangeQuery}`);
    const link = await screen.findByRole("link", {
      name: "Переглянути роботи",
    });
    fireEvent.click(link);
    await screen.findByText("Докладні записи часу");
    expect(router.state.location.search).toContain(
      type === "employees" ? `user_id=${userId}` : `project_id=${projectId}`,
    );
  },
);
it("renders client-safe preview only, uses current period and hides employee names by default", async () => {
  renderReports(`/reports/projects/${projectId}?${rangeQuery}`);
  fireEvent.click(
    await screen.findByRole("button", { name: "Звіт для клієнта" }),
  );
  const dialog = screen.getByRole("dialog");
  expect(within(dialog).getByRole("checkbox")).not.toBeChecked();
  fireEvent.click(
    within(dialog).getByRole("button", { name: "Попередній перегляд" }),
  );
  await within(dialog).findByText("Юридичний супровід");
  expect(within(dialog).getByText("ОСТЕН")).toBeInTheDocument();
  expect(within(dialog).queryByText("Позовна заява")).not.toBeInTheDocument();
  expect(dialog.textContent).not.toContain(projectId);
  expect(dialog.textContent).not.toContain(entry.time_entry_id);
  expect(calls.at(-1).params).toEqual({
    date_from: "2026-11-01",
    date_to: "2026-11-30",
    include_employee_name: "false",
  });
  fireEvent.click(within(dialog).getByRole("checkbox"));
  expect(
    within(dialog).queryByText("Юридичний супровід"),
  ).not.toBeInTheDocument();
  fireEvent.click(
    within(dialog).getByRole("button", { name: "Попередній перегляд" }),
  );
  await waitFor(() =>
    expect(calls.at(-1).params.include_employee_name).toBe("true"),
  );
  fireEvent.keyDown(dialog, { key: "Escape" });
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});
it("hides client report without export permissions", async () => {
  renderReports(`/reports/projects/${projectId}?${rangeQuery}`, [
    "reports.projects.view",
  ]);
  await screen.findByText("Розподіл часу за завданнями");
  expect(
    screen.queryByRole("button", { name: "Звіт для клієнта" }),
  ).not.toBeInTheDocument();
});
it("removes visible report content and old cache when permissions are revoked", async () => {
  const { client } = renderReports(
    `/reports/projects/${projectId}?${rangeQuery}`,
  );
  await screen.findByText("Розподіл часу за завданнями");
  act(() => {
    currentUser = { ...currentUser, permissions: [] };
    client.setQueryData(["auth", "me"], currentUser);
  });
  await screen.findByText("Немає доступу");
  expect(
    client.getQueriesData({ queryKey: ["reports", reportScope(authUser)] }),
  ).toEqual([]);
});
it.each([401, 403, 404, 413, 422, 500])(
  "handles %s without revealing server diagnostics",
  async (status) => {
    server.use(
      http.get("*/reports/projects", () =>
        HttpResponse.json({ message: "SQL traceback private" }, { status }),
      ),
    );
    renderReports(`/reports/projects?${rangeQuery}`);
    await screen.findByText(
      status === 401 ? "Немає доступу" : "Не вдалося завантажити звіт",
    );
    expect(screen.queryByText("SQL traceback private")).not.toBeInTheDocument();
    if (status !== 401)
      expect(
        screen.getByRole("button", { name: "Спробувати ще раз" }),
      ).toBeInTheDocument();
  },
);
it("shows safe empty state and retries errors", async () => {
  server.use(
    http.get(
      "*/reports/projects",
      () => new HttpResponse(null, { status: 500 }),
    ),
  );
  renderReports(`/reports/projects?${rangeQuery}`);
  await screen.findByText("Не вдалося завантажити звіт");
  server.use(
    http.get("*/reports/projects", () =>
      HttpResponse.json({ items: [], total: 0, page: 1, page_size: 25 }),
    ),
  );
  fireEvent.click(screen.getByRole("button", { name: "Спробувати ще раз" }));
  await screen.findByText("За вибраний період даних немає");
});
it("does not substitute zeros for null finance confirmations or conversion", async () => {
  server.use(
    http.get("*/reports/finances", () =>
      HttpResponse.json({
        ...reports.finances,
        summary_by_currency: [
          {
            ...reports.finances.summary_by_currency[0],
            confirmed_paid_amount: null,
            confirmed_outstanding_amount: null,
          },
        ],
        items: [
          {
            ...reports.finances.items[0],
            paid_amount: null,
            outstanding_amount: null,
          },
        ],
      }),
    ),
  );
  const { router } = renderReports(`/reports/finances?${rangeQuery}`);
  await screen.findByText("INV-1");
  expect(screen.getAllByText("Немає підтверджених даних")).toHaveLength(4);
  server.use(
    http.get("*/reports/leads", () =>
      HttpResponse.json({
        ...reports.leads,
        summary: { ...reports.leads.summary, conversion_percent: null },
      }),
    ),
  );
  await act(() => router.navigate(`/reports/leads?${rangeQuery}`));
  await screen.findByText("Немає даних");
  expect(screen.queryByText("0,00 %")).not.toBeInTheDocument();
});
it("searches permitted lookup APIs in bounded pages and applies employee, project and client filters", async () => {
  const lookups = [];
  for (const resource of ["users", "projects", "clients"])
    server.use(
      http.get(`*/api/v1/${resource}`, ({ request }) => {
        const params = Object.fromEntries(new URL(request.url).searchParams);
        lookups.push({ resource, ...params });
        return HttpResponse.json({
          items: [
            {
              id: resource === "users" ? userId : projectId,
              name:
                resource === "users"
                  ? "Олена"
                  : resource === "projects"
                    ? "Судовий проєкт"
                    : "Клієнт Б",
            },
          ],
          total: 21,
          page: Number(params.page),
          page_size: 20,
        });
      }),
    );
  renderReports(`/reports/time?${rangeQuery}&page=3`, [
    ...permissions,
    "users.view",
    "projects.view",
    "clients.view",
  ]);
  fireEvent.click(await screen.findByRole("button", { name: /^Фільтри/ }));
  await screen.findByRole("option", { name: "Судовий проєкт" });
  expect(lookups).toHaveLength(3);
  expect(lookups.every((x) => x.page_size === "20")).toBe(true);
  fireEvent.change(screen.getByRole("combobox", { name: "Співробітник" }), {
    target: { value: userId },
  });
  await waitFor(() => expect(calls.at(-1).params.user_id).toBe(userId));
  fireEvent.change(screen.getByRole("combobox", { name: "Проєкт" }), {
    target: { value: projectId },
  });
  await waitFor(() => expect(calls.at(-1).params.project_id).toBe(projectId));
  fireEvent.change(screen.getByRole("combobox", { name: "Клієнт" }), {
    target: { value: projectId },
  });
  await waitFor(() => expect(calls.at(-1).params.client_id).toBe(projectId));
  expect(calls.at(-1).params.page).toBe("1");
  fireEvent.change(screen.getByRole("textbox", { name: "Пошук: Проєкт" }), {
    target: { value: "Суд" },
  });
  await waitFor(() =>
    expect(
      lookups.some((x) => x.resource === "projects" && x.search === "Суд"),
    ).toBe(true),
  );
});
it("hides previous results while a changed range is loading", async () => {
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  let waiting = false;
  server.use(
    http.get("*/reports/*", async ({ request }) => {
      const url = new URL(request.url);
      const path = url.pathname.split("/reports/")[1];
      if (url.searchParams.get("date_to") === "2026-11-29") {
        waiting = true;
        await gate;
      }
      return HttpResponse.json(reports[path]);
    }),
  );
  renderReports();
  await screen.findByText("Докладні записи часу");
  fireEvent.change(screen.getByLabelText("Період по"), {
    target: { value: "2026-11-29" },
  });
  await waitFor(() => expect(waiting).toBe(true));
  expect(screen.queryByText("Усього: 3,00 год")).not.toBeInTheDocument();
  expect(screen.getAllByLabelText("Завантаження звіту")).toHaveLength(2);
  await act(async () => release());
  await screen.findByText("Усього: 3,00 год");
});
it("shows a safe network error", async () => {
  server.use(http.get("*/reports/finances", () => HttpResponse.error()));
  renderReports(`/reports/finances?${rangeQuery}`);
  await screen.findByText("Не вдалося завантажити звіт");
  expect(
    screen.getByText("Не вдалося виконати запит. Спробуйте ще раз"),
  ).toBeInTheDocument();
});

it("exports the active URL filters after pagination and filter changes", async () => {
  const downloaded = [];
  const originalGet = apiClient.get.bind(apiClient);
  const get = vi.spyOn(apiClient, "get").mockImplementation((path, config) => {
    if (path !== "/reports/time/export") return originalGet(path, config);
    downloaded.push(
      Object.fromEntries(
        Object.entries(config.params).map(([key, value]) => [
          key,
          String(value),
        ]),
      ),
    );
    return Promise.resolve({
      data: new Blob(["PK"], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }),
      headers: {
        "content-type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      },
    });
  });
  const create = vi
    .spyOn(URL, "createObjectURL")
    .mockReturnValue("blob:screen-export");
  const click = vi
    .spyOn(HTMLAnchorElement.prototype, "click")
    .mockImplementation(() => {});
  try {
    renderReports(
      `/reports/time?${rangeQuery}&user_id=${userId}&project_id=${projectId}&page=3`,
    );
    await screen.findByText("Докладні записи часу");
    openFilters();
    fireEvent.change(
      screen.getByRole("combobox", { name: "Оплачуваність проєкту" }),
      { target: { value: "true" } },
    );
    await screen.findByText("Докладні записи часу");
    fireEvent.click(screen.getByRole("button", { name: "Експорт" }));
    fireEvent.click(screen.getByRole("button", { name: "Завантажити Excel" }));
    await waitFor(() => expect(click).toHaveBeenCalled());
    expect(downloaded).toEqual([
      {
        date_from: "2026-11-01",
        date_to: "2026-11-30",
        user_id: userId,
        project_id: projectId,
        billable: "true",
        page: "1",
        page_size: "25",
        sort_by: "started_at",
        sort_order: "desc",
        view: "detailed",
        format: "xlsx",
      },
    ]);
  } finally {
    get.mockRestore();
    create.mockRestore();
    click.mockRestore();
  }
});
it("keeps the project detail employee filter in both the URL and the request", async () => {
  server.use(
    http.get("*/api/v1/users", () =>
      HttpResponse.json({
        items: [{ id: userId, name: "Олена" }],
        total: 1,
        page: 1,
        page_size: 20,
      }),
    ),
  );
  const { router } = renderReports(
    `/reports/projects/${projectId}?${rangeQuery}`,
    [...permissions, "users.view"],
  );
  fireEvent.click(await screen.findByRole("button", { name: /^Фільтри/ }));
  await screen.findByRole("option", { name: "Олена" });
  fireEvent.change(screen.getByRole("combobox", { name: "Співробітник" }), {
    target: { value: userId },
  });
  await waitFor(() => expect(calls.at(-1).params.user_id).toBe(userId));
  expect(router.state.location.search).toContain(`user_id=${userId}`);
});

it("closes only the export disclosure on Escape before closing the client dialog", async () => {
  renderReports(`/reports/projects/${projectId}?${rangeQuery}`);
  fireEvent.click(
    await screen.findByRole("button", { name: "Звіт для клієнта" }),
  );
  const dialog = screen.getByRole("dialog");
  fireEvent.click(within(dialog).getByRole("button", { name: "Експорт" }));
  fireEvent.keyDown(
    within(dialog).getByRole("button", { name: "Завантажити Excel" }),
    { key: "Escape" },
  );
  expect(screen.getByRole("dialog")).toBeInTheDocument();
  expect(
    within(dialog).queryByRole("button", { name: "Завантажити Excel" }),
  ).not.toBeInTheDocument();
  fireEvent.keyDown(dialog, { key: "Escape" });
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

it("hides the whole time report if either scoped endpoint denies access", async () => {
  server.use(
    http.get("*/reports/time/entries", () =>
      HttpResponse.json({ message: "private" }, { status: 403 }),
    ),
  );
  renderReports();
  await screen.findByText("Не вдалося завантажити звіт");
  expect(screen.queryByText("Відпрацьовано годин")).not.toBeInTheDocument();
  expect(screen.queryByText("Час за співробітниками")).not.toBeInTheDocument();
});
it("closes client preview and removes its cache when export permissions are revoked", async () => {
  const { client } = renderReports(
    `/reports/projects/${projectId}?${rangeQuery}`,
  );
  fireEvent.click(
    await screen.findByRole("button", { name: "Звіт для клієнта" }),
  );
  fireEvent.click(
    within(screen.getByRole("dialog")).getByRole("button", {
      name: "Попередній перегляд",
    }),
  );
  await screen.findByText("Юридичний супровід");
  act(() => {
    currentUser = { ...currentUser, permissions: ["reports.projects.view"] };
    client.setQueryData(["auth", "me"], currentUser);
  });
  await waitFor(() =>
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
  );
  expect(screen.queryByText("Юридичний супровід")).not.toBeInTheDocument();
  expect(
    client.getQueriesData({ queryKey: ["reports", reportScope(authUser)] }),
  ).toEqual([]);
});

it("keeps advanced filters collapsed while preserving active URL filters", async () => {
  renderReports(`/reports/time?${rangeQuery}&billable=true`);
  await screen.findByText("Докладні записи часу");
  const toggle = screen.getByRole("button", { name: /^Фільтри/ });
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(within(toggle).getByText("1")).toBeInTheDocument();
  expect(
    screen.queryByRole("combobox", { name: "Оплачуваність проєкту" }),
  ).not.toBeInTheDocument();
  expect(calls.find((x) => x.path === "time").params.billable).toBe("true");
  fireEvent.click(toggle);
  expect(
    screen.getByRole("combobox", { name: "Оплачуваність проєкту" }),
  ).toHaveValue("true");
  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute("aria-expanded", "false");
});

it.each([true, false])("shows the responsible employee name from report aggregates, with users.view=%s", async canViewUsers => {
  server.use(http.get("*/reports/leads", () => HttpResponse.json({
    ...reports.leads,
    items: [{ ...reports.leads.items[0], responsible_user_id: userId }],
    by_responsible: [{ user_id: userId, user_name: "Ірина Петренко", count: 1 }],
  })));
  renderReports(`/reports/leads?${rangeQuery}`, [...permissions, ...(canViewUsers ? ["users.view"] : [])]);
  const table = await screen.findByRole("table", { name: "Звернення за період" });
  expect(within(table).getByText("Ірина Петренко")).toBeInTheDocument();
  expect(within(table).queryByText("Відкрити співробітника")).not.toBeInTheDocument();
  if (canViewUsers) expect(within(table).getByRole("link", { name: "Ірина Петренко" })).toHaveAttribute("href", `/users/${userId}`);
  else expect(within(table).queryByRole("link", { name: "Ірина Петренко" })).not.toBeInTheDocument();
});

it("shows agency counts from the full report aggregate rather than the current page", async () => {
  const requests = [];
  server.use(http.get("*/reports/leads", ({ request }) => {
    requests.push(new URL(request.url));
    return HttpResponse.json({
    ...reports.leads,
    by_agency: [
      { agency_id: "agency-small", agency_name: "Агенція Б", count: 4 },
      { agency_id: "agency-large", agency_name: "Агенція А", count: 30 },
      { agency_id: null, agency_name: null, count: 2 },
    ],
  }); }));
  renderReports(`/reports/leads?${rangeQuery}`);
  const chart = await screen.findByRole("img", { name: /^Звернення за агентствами:/ });
  expect(chart).toHaveAccessibleName("Звернення за агентствами: Агенція А: 30; Агенція Б: 4; Без агентства: 2");
  expect(within(chart).getByText("30")).toBeInTheDocument();
  expect(requests).toHaveLength(1);
  expect(requests[0].searchParams.get("date_from")).toBe("2026-11-01");
});

it("shows an unavailable message when agency aggregation is absent", async () => {
  renderReports(`/reports/leads?${rangeQuery}`);
  expect(await screen.findByText("Зведення за агентствами поки недоступне")).toBeInTheDocument();
  expect(screen.queryByRole("img", { name: /^Звернення за агентствами:/ })).not.toBeInTheDocument();
});

it("shows an empty chart for an empty agency aggregate", async () => {
  server.use(http.get("*/reports/leads", () => HttpResponse.json({ ...reports.leads, by_agency: [] })));
  renderReports(`/reports/leads?${rangeQuery}`);
  await screen.findByText("Звернення за агентствами");
  expect(screen.queryByText("Зведення за агентствами поки недоступне")).not.toBeInTheDocument();
  expect(screen.queryByRole("img", { name: /^Звернення за агентствами:/ })).not.toBeInTheDocument();
});

it("resolves project and responsible names for event rows containing only IDs", async () => {
  server.use(
    http.get(`*/projects/${projectId}`, () => HttpResponse.json({ project: { id: projectId, name: "Проєкт події" } })),
    http.get(`*/users/${userId}`, () => HttpResponse.json({ user: { id: userId, first_name: "Олена", last_name: "Коваль" } })),
  );
  renderReports(`/reports/events?${rangeQuery}`, [...permissions, "projects.view", "users.view"]);
  const project = await screen.findByRole("link", { name: "Проєкт події" });
  expect(project).toHaveAttribute("href", `/projects/${projectId}`);
  expect(await screen.findByRole("link", { name: "Коваль Олена" })).toHaveAttribute("href", `/users/${userId}`);
});

it("shows supplied event names without lookup permissions and handles absent references", async () => {
  server.use(http.get("*/reports/events", () => HttpResponse.json({ ...reports.events, items: [
    { ...reports.events.items[0], project_name: "Проєкт події", responsible_user_name: "Олена Коваль" },
    { ...reports.events.items[0], event_id: "empty", project_id: null, responsible_user_id: null },
  ] })));
  renderReports(`/reports/events?${rangeQuery}`, ["reports.events.view"]);
  const table = await screen.findByRole("table", { name: "Події за період" });
  expect(within(table).getByText("Проєкт події")).toBeInTheDocument();
  expect(within(table).getByText("Олена Коваль")).toBeInTheDocument();
  expect(within(table).queryByRole("link")).not.toBeInTheDocument();
  expect(within(table).getAllByText("—")).toHaveLength(2);
});
