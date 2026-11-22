import { beforeEach, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { http, HttpResponse } from "msw";
import { server } from "@/test/server";
import { renderWithQuery } from "@/test/test-utils";
import { FinancesPage } from "../pages/FinancesPage";
import { ProjectFinanceExtension } from "../components/ProjectFinanceExtension";
import { InvoiceForm } from "@/features/invoices/components/InvoiceForm";
import { OperationRegister } from "../components/OperationRegister";
import {
  OperationFormDialog,
  OperationVoidDialog,
} from "../components/OperationDialogs";
import { ExpenseCategoriesDialog } from "../components/ExpenseCategoriesDialog";
import { FinanceSummaryCards } from "../components/FinanceShared";
const access = vi.hoisted(() => ({
  permissions: [
    "payments.view",
    "payments.create",
    "payments.update",
    "payments.void",
    "expenses.project.view",
    "expenses.project.create",
    "expense_categories.view",
  ],
}));
vi.mock("@/features/auth/hooks/useAuth", () => ({
  useAuth: () => ({
    user: { id: "user", permissions: access.permissions },
    hasPermission: (code) => access.permissions.includes(code),
  }),
}));
const payment = {
  id: "payment",
  invoice_id: "invoice",
  project_id: "project",
  client_id: "client",
  invoice_number: "INV-1",
  amount: "25.00",
  currency: "UAH",
  payment_date: "2026-11-19",
  status: "confirmed",
  version: 3,
  invoice_summary: {
    invoice_amount: "100.00",
    confirmed_paid_amount: "25.00",
    outstanding_amount: "75.00",
    reconciliation_status: "verified",
  },
};
beforeEach(() => {
  server.use(
    http.get("/api/v1/invoices/invoice/payments", () =>
      HttpResponse.json({
        invoice: {
          id: "invoice",
          number: "INV-1",
          amount: "100.00",
          currency: "UAH",
        },
        summary: {
          confirmed_paid_amount: "25.00",
          outstanding_amount: "75.00",
          payment_status: "partially_paid",
          reconciliation_status: "verified",
          legacy_payment_status: null,
        },
        items: [],
        page: 1,
        page_size: 1,
        total: 0,
      }),
    ),
  );
  access.permissions = [
    "payments.view",
    "payments.create",
    "payments.update",
    "payments.void",
    "expenses.project.view",
    "expenses.project.create",
    "expense_categories.view",
  ];
  server.use(
    http.get("/api/v1/projects/project/invoices/invoice", () =>
      HttpResponse.json({
        id: "invoice",
        project_id: "project",
        amount: "100.00",
        paid_amount: "25.00",
        outstanding_amount: "75.00",
        currency: "UAH",
      }),
    ),
  );
  server.use(
    http.get("/api/v1/invoices", () =>
      HttpResponse.json({ items: [], page: 1, page_size: 25, total: 0 }),
    ),
  );
  server.use(
    http.get("/api/v1/auth/csrf", () =>
      HttpResponse.json({ csrf_token: "csrf" }),
    ),
  );
});
const render = (ui) => renderWithQuery(<MemoryRouter>{ui}</MemoryRouter>);
it("renders paginated server payment list and performs server sorting", async () => {
  const requests = [];
  server.use(
    http.get("/api/v1/payments", ({ request }) => {
      requests.push(new URL(request.url).searchParams);
      return HttpResponse.json({
        items: [payment],
        page: 1,
        page_size: 25,
        total: 26,
      });
    }),
  );
  render(<OperationRegister kind="payments" />);
  expect(await screen.findByText("INV-1")).toBeInTheDocument();
  await userEvent.click(screen.getAllByRole("button", { name: "Далі" }).at(-1));
  await waitFor(() => expect(requests.at(-1).get("page")).toBe("2"));
  await userEvent.selectOptions(screen.getByLabelText("Сортування"), "amount");
  await waitFor(() => expect(requests.at(-1).get("sort_by")).toBe("amount"));
  expect(requests.at(-1).get("page")).toBe("1");
  expect(requests.at(-1).get("page_size")).toBe("25");
});
it("hides payment create/update/void actions without permissions", async () => {
  access.permissions = ["payments.view"];
  server.use(
    http.get("/api/v1/payments", () =>
      HttpResponse.json({ items: [payment], page: 1, page_size: 25, total: 1 }),
    ),
  );
  render(<OperationRegister kind="payments" />);
  await screen.findByText("INV-1");
  expect(
    screen.queryByRole("button", { name: "Додати платіж" }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Редагувати" }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Скасувати" }),
  ).not.toBeInTheDocument();
});
it("keeps voided payments read-only", async () => {
  server.use(
    http.get("/api/v1/payments", () =>
      HttpResponse.json({
        items: [{ ...payment, status: "voided" }],
        page: 1,
        page_size: 25,
        total: 1,
      }),
    ),
  );
  render(<OperationRegister kind="payments" />);
  await screen.findByText("INV-1");
  expect(
    screen.queryByRole("button", { name: "Редагувати" }),
  ).not.toBeInTheDocument();
});
it("sends body version when editing and closes only after server confirmation", async () => {
  let body;
  const success = vi.fn();
  server.use(
    http.patch("/api/v1/payments/payment", async ({ request }) => {
      body = await request.json();
      return HttpResponse.json(payment);
    }),
  );
  render(
    <OperationFormDialog
      kind="payments"
      operation={payment}
      onClose={vi.fn()}
      onSuccess={success}
    />,
  );
  await userEvent.clear(screen.getByLabelText("Сума"));
  await userEvent.type(screen.getByLabelText("Сума"), "30,01");
  await userEvent.click(screen.getByRole("button", { name: "Зберегти" }));
  await waitFor(() => expect(success).toHaveBeenCalled());
  expect(body).toMatchObject({ amount: "30.01", version: 3 });
  expect(body).not.toHaveProperty("invoice_id");
  expect(body).not.toHaveProperty("currency");
});
it("requires a void reason and sends it through CSRF client", async () => {
  let body, csrf;
  const success = vi.fn();
  server.use(
    http.post("/api/v1/payments/payment/void", async ({ request }) => {
      body = await request.json();
      csrf = request.headers.get("X-CSRF-Token");
      return HttpResponse.json(payment);
    }),
  );
  render(
    <OperationVoidDialog
      kind="payments"
      operation={payment}
      onClose={vi.fn()}
      onSuccess={success}
    />,
  );
  expect(
    screen.getByRole("button", { name: "Скасувати платіж" }),
  ).toBeDisabled();
  await userEvent.type(
    screen.getByLabelText("Причина скасування"),
    "Помилкова операція",
  );
  await userEvent.click(
    screen.getByRole("button", { name: "Скасувати платіж" }),
  );
  await waitFor(() => expect(success).toHaveBeenCalled());
  expect(body.reason).toBe("Помилкова операція");
  expect(csrf).toBe("csrf");
});
it("does not replace unknown summary values with zero", () => {
  render(
    <FinanceSummaryCards
      data={{
        by_currency: [
          { currency: "UAH", received_payments: null, cash_result: "0.00" },
          { currency: "EUR", cash_result: "10.00" },
        ],
      }}
    />,
  );
  expect(screen.getByText("Немає підтверджених даних")).toBeInTheDocument();
  expect(screen.getByText("UAH")).toBeInTheDocument();
  expect(screen.getByText("EUR")).toBeInTheDocument();
});
it("blocks payment creation for legacy invoice and retains unknown balance", async () => {
  server.use(
    http.get("/api/v1/invoices/invoice/payments", () =>
      HttpResponse.json({
        summary: {
          reconciliation_status: "required",
          confirmed_paid_amount: null,
          outstanding_amount: null,
        },
        items: [],
        page: 1,
        page_size: 25,
        total: 0,
      }),
    ),
  );
  render(
    <OperationRegister
      kind="payments"
      invoice={{ id: "invoice", currency: "UAH" }}
    />,
  );
  expect(await screen.findByText("Потрібна звірка оплат")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Додати платіж" })).toBeDisabled();
});
it("creates a partial payment with invoice currency and idempotency key", async () => {
  server.use(
    http.get("/api/v1/invoices/invoice/payments", () =>
      HttpResponse.json({
        invoice: {
          id: "invoice",
          number: "INV-1",
          amount: "100.00",
          currency: "EUR",
        },
        summary: {
          confirmed_paid_amount: "25.00",
          outstanding_amount: "75.00",
          payment_status: "partially_paid",
          reconciliation_status: "verified",
        },
        items: [],
        page: 1,
        page_size: 1,
        total: 0,
      }),
    ),
  );
  let body, key;
  const success = vi.fn();
  const invoice = {
    id: "invoice",
    project_id: "project",
    invoice_number: "INV-1",
    amount: "100.00",
    paid_amount: "25.00",
    outstanding_amount: "75.00",
    currency: "EUR",
    payment_reconciliation_status: "verified",
  };
  server.use(
    http.get("/api/v1/projects/project/invoices/invoice", () =>
      HttpResponse.json(invoice),
    ),
    http.post("/api/v1/payments", async ({ request }) => {
      body = await request.json();
      key = request.headers.get("Idempotency-Key");
      return HttpResponse.json(payment);
    }),
  );
  render(
    <OperationFormDialog
      kind="payments"
      invoice={invoice}
      onClose={vi.fn()}
      onSuccess={success}
    />,
  );
  await waitFor(() =>
    expect(screen.getByDisplayValue("EUR")).toBeInTheDocument(),
  );
  await userEvent.type(screen.getByLabelText("Сума"), "50,00");
  await userEvent.click(screen.getByRole("button", { name: "Зберегти" }));
  await waitFor(() => expect(success).toHaveBeenCalled());
  expect(body).toMatchObject({
    invoice_id: "invoice",
    amount: "50.00",
    currency: "EUR",
  });
  expect(key).toBeTruthy();
  expect(body).not.toHaveProperty("paid_amount");
});
it("rejects overpayment without posting", async () => {
  let calls = 0;
  const invoice = {
    id: "invoice",
    project_id: "project",
    amount: "100.00",
    paid_amount: "25.00",
    outstanding_amount: "75.00",
    currency: "UAH",
  };
  server.use(
    http.get("/api/v1/projects/project/invoices/invoice", () =>
      HttpResponse.json(invoice),
    ),
    http.post("/api/v1/payments", () => {
      calls++;
      return HttpResponse.json(payment);
    }),
  );
  render(
    <OperationFormDialog
      kind="payments"
      invoice={invoice}
      onClose={vi.fn()}
      onSuccess={vi.fn()}
    />,
  );
  await userEvent.type(screen.getByLabelText("Сума"), "76");
  await userEvent.click(screen.getByRole("button", { name: "Зберегти" }));
  expect(
    await screen.findByText(/Сума платежу перевищує залишок/),
  ).toBeInTheDocument();
  expect(calls).toBe(0);
});
it("shows version conflict and never auto overwrites", async () => {
  let calls = 0;
  server.use(
    http.patch("/api/v1/payments/payment", () => {
      calls++;
      return HttpResponse.json({ detail: "Stale version" }, { status: 409 });
    }),
  );
  render(
    <OperationFormDialog
      kind="payments"
      operation={payment}
      onClose={vi.fn()}
      onSuccess={vi.fn()}
    />,
  );
  await userEvent.click(screen.getByRole("button", { name: "Зберегти" }));
  expect(await screen.findByText(/Конфлікт даних/)).toBeInTheDocument();
  expect(calls).toBe(1);
});
it("creates project expense with null-free project association and no scope field", async () => {
  let body;
  const success = vi.fn();
  server.use(
    http.get("/api/v1/expense-categories", () =>
      HttpResponse.json({
        items: [{ id: "category", name: "Судовий збір", is_active: true }],
        total: 1,
        page: 1,
        page_size: 25,
      }),
    ),
    http.post("/api/v1/expenses", async ({ request }) => {
      body = await request.json();
      return HttpResponse.json({ id: "expense" });
    }),
  );
  render(
    <OperationFormDialog
      kind="expenses"
      projectId="project"
      onClose={vi.fn()}
      onSuccess={success}
    />,
  );
  await screen.findByText("Судовий збір");
  expect(screen.queryByLabelText("Тип витрати")).not.toBeInTheDocument();
  await userEvent.selectOptions(screen.getByLabelText("Категорія"), "category");
  await userEvent.type(screen.getByLabelText("Сума"), "3200");
  await userEvent.click(screen.getByRole("button", { name: "Зберегти" }));
  await waitFor(() => expect(success).toHaveBeenCalled());
  expect(body).toMatchObject({
    project_id: "project",
    category_id: "category",
    amount: "3200.00",
  });
  expect(body).not.toHaveProperty("scope");
});
it("creates company salary expense as one expense with project_id null", async () => {
  access.permissions.push("expenses.company.create");
  let body;
  const success = vi.fn();
  server.use(
    http.get("/api/v1/expense-categories", ({ request }) => {
      expect(new URL(request.url).searchParams.get("is_active")).toBe("true");
      return HttpResponse.json({
        items: [{ id: "salary", name: "Заробітна плата", is_active: true }],
        total: 1,
        page: 1,
        page_size: 25,
      });
    }),
    http.post("/api/v1/expenses", async ({ request }) => {
      body = await request.json();
      return HttpResponse.json({ id: "salary-expense" });
    }),
  );
  render(
    <OperationFormDialog
      kind="expenses"
      onClose={vi.fn()}
      onSuccess={success}
    />,
  );
  await screen.findByText("Заробітна плата");
  await userEvent.selectOptions(screen.getByLabelText("Категорія"), "salary");
  await userEvent.type(screen.getByLabelText("Сума"), "150000");
  await userEvent.click(screen.getByRole("button", { name: "Зберегти" }));
  await waitFor(() => expect(success).toHaveBeenCalled());
  expect(body.project_id).toBeNull();
  expect(body.amount).toBe("150000.00");
  expect(body).not.toHaveProperty("scope");
});
it("does not offer company scope without company create permission", async () => {
  access.permissions.push("projects.view");
  server.use(
    http.get("/api/v1/projects", () =>
      HttpResponse.json({ items: [], total: 0 }),
    ),
    http.get("/api/v1/expense-categories", () =>
      HttpResponse.json({ items: [], total: 0 }),
    ),
  );
  render(
    <OperationFormDialog
      kind="expenses"
      onClose={vi.fn()}
      onSuccess={vi.fn()}
    />,
  );
  expect(
    screen.queryByRole("option", { name: "Загальна витрата фірми" }),
  ).not.toBeInTheDocument();
});
it("manages category names and deactivation while preserving historical entries", async () => {
  let active = true;
  const bodies = [];
  server.use(
    http.get("/api/v1/expense-categories", () =>
      HttpResponse.json({
        items: [{ id: "cat", code: "fees", name: "Збори", is_active: active }],
        total: 1,
        page: 1,
        page_size: 25,
      }),
    ),
    http.patch("/api/v1/expense-categories/cat", async ({ request }) => {
      const body = await request.json();
      bodies.push(body);
      active = body.is_active ?? active;
      return HttpResponse.json({});
    }),
  );
  render(<ExpenseCategoriesDialog onClose={vi.fn()} />);
  await screen.findByText("Збори");
  await userEvent.click(screen.getByRole("button", { name: "Деактивувати" }));
  await screen.findByText("Неактивна");
  expect(bodies[0]).toEqual({ is_active: false });
  await userEvent.click(screen.getByRole("button", { name: "Активувати" }));
  await screen.findByText("Активна");
  expect(bodies[1]).toEqual({ is_active: true });
  expect(
    screen.queryByRole("button", { name: "Видалити" }),
  ).not.toBeInTheDocument();
});
it("shows category duplicate code conflict without discarding the form", async () => {
  server.use(
    http.get("/api/v1/expense-categories", () =>
      HttpResponse.json({ items: [], total: 0, page: 1, page_size: 25 }),
    ),
    http.post("/api/v1/expense-categories", () =>
      HttpResponse.json({ detail: "Duplicate" }, { status: 409 }),
    ),
  );
  render(<ExpenseCategoriesDialog onClose={vi.fn()} />);
  await userEvent.click(
    screen.getByRole("button", { name: "Створити категорію" }),
  );
  await userEvent.type(screen.getByLabelText("Назва"), "Комісії");
  await userEvent.type(screen.getByLabelText("Код"), "fees");
  await userEvent.click(screen.getByRole("button", { name: "Зберегти" }));
  await screen.findByText(/Конфлікт даних/);
  expect(screen.getByLabelText("Код")).toHaveValue("fees");
});
it("retains uncertain operation in mutation cache after form unmount and retries the same key", async () => {
  let attempts = 0;
  const keys = [];
  const payloads = [];
  const invoice = {
    id: "invoice",
    project_id: "project",
    amount: "100.00",
    outstanding_amount: "75.00",
    currency: "UAH",
  };
  server.use(
    http.get("/api/v1/payments", () =>
      HttpResponse.json({ items: [], page: 1, page_size: 25, total: 0 }),
    ),
    http.post("/api/v1/payments", async ({ request }) => {
      attempts++;
      keys.push(request.headers.get("Idempotency-Key"));
      payloads.push(await request.json());
      return attempts === 1 ? HttpResponse.error() : HttpResponse.json(payment);
    }),
  );
  const view = render(
    <OperationFormDialog
      kind="payments"
      invoice={invoice}
      onClose={vi.fn()}
      onSuccess={vi.fn()}
    />,
  );
  await userEvent.type(screen.getByLabelText("Сума"), "10");
  await userEvent.click(screen.getByRole("button", { name: "Зберегти" }));
  await screen.findByText(/Результат запиту невідомий/);
  view.unmount();
  renderWithQuery(
    <MemoryRouter>
      <OperationRegister kind="payments" />
    </MemoryRouter>,
    { client: view.client },
  );
  await screen.findByText(/Результат попереднього створення невідомий/);
  await userEvent.click(
    screen.getByRole("button", { name: "Перевірити / повторити запит" }),
  );
  await screen.findByText("Результат операції підтверджено");
  expect(keys[0]).toBe(keys[1]);
  expect(payloads[0]).toEqual(payloads[1]);
});
it("rejects direct company overview URL for project-only permissions", async () => {
  access.permissions = ["finances.project.view", "expenses.project.view"];
  renderWithQuery(
    <MemoryRouter initialEntries={["/finances/overview"]}>
      <Routes>
        <Route path="/finances/:financeTab" element={<FinancesPage />} />
        <Route path="/forbidden" element={<p>Доступ заборонено</p>} />
      </Routes>
    </MemoryRouter>,
  );
  expect(await screen.findByText("Доступ заборонено")).toBeInTheDocument();
});
it("requests project finance and expenses with project_id, never company aggregates", async () => {
  access.permissions = ["finances.project.view", "expenses.project.view"];
  const scopes = [];
  server.use(
    http.get("/api/v1/finances/projects/project", () =>
      HttpResponse.json({
        project: { id: "project", name: "Справа" },
        by_currency: [
          {
            currency: "UAH",
            invoiced_amount: "100.00",
            received_payments: "25.00",
            project_expenses: "5.00",
            outstanding_amount: "75.00",
            cash_result_before_overheads: "20.00",
            unreconciled_invoices_count: 0,
          },
        ],
      }),
    ),
    http.get("/api/v1/finances/expenses/by-category", ({ request }) => {
      const params = new URL(request.url).searchParams;
      scopes.push([params.get("scope"), params.get("project_id")]);
      return HttpResponse.json({ by_currency: [] });
    }),
    http.get("/api/v1/expenses", ({ request }) => {
      const params = new URL(request.url).searchParams;
      scopes.push([params.get("scope"), params.get("project_id")]);
      return HttpResponse.json({ items: [], total: 0, page: 1, page_size: 25 });
    }),
  );
  render(<ProjectFinanceExtension project={{ id: "project" }} />);
  expect(
    await screen.findByText("Грошовий результат проєкту до загальних витрат"),
  ).toBeInTheDocument();
  await waitFor(() => expect(scopes).toHaveLength(2));
  expect(scopes).toEqual([
    ["project", "project"],
    ["project", "project"],
  ]);
  expect(screen.queryByText("Витрати фірми")).not.toBeInTheDocument();
});
it("shows legacy debt as unconfirmed instead of unpaid or zero", async () => {
  access.permissions = ["finances.debts.view"];
  server.use(
    http.get("/api/v1/finances/debts", () =>
      HttpResponse.json({
        items: [
          {
            invoice_id: "invoice",
            project_id: "project",
            client_id: "client",
            invoice_number: "LEGACY",
            invoice_amount: "100.00",
            currency: "UAH",
            confirmed_paid_amount: null,
            outstanding_amount: null,
            payment_status: "unpaid",
            reconciliation_status: "required",
            legacy_payment_status: "paid",
          },
        ],
        totals_by_currency: [],
        page: 1,
        page_size: 25,
        total: 1,
      }),
    ),
  );
  render(<OperationRegister kind="debts" />);
  await screen.findByText("LEGACY");
  expect(screen.getAllByText("Немає підтверджених даних")).toHaveLength(2);
  expect(screen.getByText(/Історично: Оплачено/)).toBeInTheDocument();
});
it("invoice form has no paid_amount field or locally calculated balance", () => {
  render(<InvoiceForm onSubmit={vi.fn()} onCancel={vi.fn()} />);
  expect(screen.queryByLabelText("Оплачено")).not.toBeInTheDocument();
  expect(screen.queryByText(/Попередній залишок/)).not.toBeInTheDocument();
});
