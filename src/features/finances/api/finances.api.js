import contract from "./contract.json";
import { apiClient } from "@/api/client";

const id = encodeURIComponent;
const params = (filters = {}) =>
  Object.fromEntries(
    Object.entries(filters).filter(
      ([, value]) => value !== "" && value != null,
    ),
  );
const read = async (path, filters, signal) => {
  const template = path
    .replace(/^\/payments\/[^/]+$/, "/payments/{payment_id}")
    .replace(/^\/expenses\/[^/]+$/, "/expenses/{expense_id}")
    .replace(/\/invoices\/[^/]+\/payments$/, "/invoices/{invoice_id}/payments")
    .replace(/\/finances\/projects\/[^/]+$/, "/finances/projects/{project_id}");
  const allowed = contract[template]?.get || [];
  return (
    await apiClient.get(path, {
      params: Object.fromEntries(
        Object.entries(params(filters)).filter(([key]) =>
          allowed.includes(key),
        ),
      ),
      signal,
    })
  ).data;
};
const create = async (path, payload, key) => {
  if (!key) throw new Error("Відсутній ключ фінансової операції");
  return (
    await apiClient.post(path, payload, { headers: { "Idempotency-Key": key } })
  ).data;
};
const update = async (path, payload) =>
  (await apiClient.patch(path, payload)).data;
const voidOperation = async (path, reason) => {
  if (!reason?.trim()) throw new Error("Вкажіть причину скасування");
  return (await apiClient.post(`${path}/void`, { reason: reason.trim() })).data;
};

export const paymentsApi = {
  list: (filters, signal) => read("/payments", filters, signal),
  detail: (paymentId, signal) => read(`/payments/${id(paymentId)}`, {}, signal),
  invoice: (invoiceId, filters, signal) =>
    read(`/invoices/${id(invoiceId)}/payments`, filters, signal),
  create: (payload, key) => create("/payments", payload, key),
  update: (paymentId, payload) => update(`/payments/${id(paymentId)}`, payload),
  void: (paymentId, reason) =>
    voidOperation(`/payments/${id(paymentId)}`, reason),
};
export const expensesApi = {
  list: (filters, signal) => read("/expenses", filters, signal),
  detail: (expenseId, signal) => read(`/expenses/${id(expenseId)}`, {}, signal),
  create: (payload, key) => create("/expenses", payload, key),
  update: (expenseId, payload) => update(`/expenses/${id(expenseId)}`, payload),
  void: (expenseId, reason) =>
    voidOperation(`/expenses/${id(expenseId)}`, reason),
};
export const expenseCategoriesApi = {
  list: (filters, signal) => read("/expense-categories", filters, signal),
  create: async (payload) =>
    (await apiClient.post("/expense-categories", payload)).data,
  update: (categoryId, payload) =>
    update(`/expense-categories/${id(categoryId)}`, payload),
};
export const financesApi = {
  overview: (filters, signal) => read("/finances/overview", filters, signal),
  cashFlow: (filters, signal) => read("/finances/cash-flow", filters, signal),
  debts: (filters, signal) => read("/finances/debts", filters, signal),
  project: (projectId, filters, signal) =>
    read(`/finances/projects/${id(projectId)}`, filters, signal),
  byCategory: (filters, signal) =>
    read("/finances/expenses/by-category", filters, signal),
};
