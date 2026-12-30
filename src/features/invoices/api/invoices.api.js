import { ApiError, apiClient } from "@/api/client";
import { endpoints } from "@/api/endpoints";
import { listResult, unwrap } from "@/lib/api-data";

const projectPath = (projectId) => `/projects/${encodeURIComponent(projectId)}`;
const invoicesPath = (projectId) => `${projectPath(projectId)}/invoices`;
const invoicePath = (projectId, invoiceId) => `${invoicesPath(projectId)}/${encodeURIComponent(invoiceId)}`;
const cleanParams = (params = {}) => Object.fromEntries(Object.entries(params).filter(([, value]) => value !== "" && value != null));

export async function getInvoices(projectId, params) { return listResult(await apiClient.get(invoicesPath(projectId), { params }), "invoices"); }
export async function getAllInvoices(params) { return listResult(await apiClient.get(endpoints.invoices, { params: cleanParams(params) }), "invoices"); }
export async function getInvoice(projectId, invoiceId) { return unwrap(await apiClient.get(invoicePath(projectId, invoiceId)), ["invoice"]); }
export async function createInvoice(projectId, data) { return unwrap(await apiClient.post(invoicesPath(projectId), data), ["invoice"]); }
export async function updateInvoice(projectId, invoiceId, data) { return unwrap(await apiClient.patch(invoicePath(projectId, invoiceId), data), ["invoice"]); }
export async function deleteInvoice(projectId, invoiceId) { await apiClient.delete(invoicePath(projectId, invoiceId)); }
export async function getFinanceSummary(projectId) { return unwrap(await apiClient.get(`${projectPath(projectId)}/finance/summary`), ["summary", "finance_summary"]); }
export async function getInvoicePdf(projectId, invoiceId) {
  try { return await apiClient.get(`${invoicePath(projectId, invoiceId)}/pdf`, { responseType: "blob" }); }
  catch (error) {
    let body = error.data;
    if (error.data instanceof Blob) {
      try { body = JSON.parse(await error.data.text()); } catch { throw error; }
    }
    if (/tax code.*linked client/i.test(body?.message || "")) throw new ApiError("Для PDF рахунку заповніть ЄДРПОУ або РНОКПП у картці клієнта", { status: error.status, data: body });
    if (/Invoice PDF requires issuer name, issuer details, recipient details for this client, payment details for this currency, and a readable Cyrillic TrueType font\.?/i.test(body?.message || "")) {
      throw new ApiError("Не вдалося сформувати PDF рахунку. Перевірте найменування та реквізити виконавця, платіжні реквізити для валюти рахунку в налаштуваннях і реквізити клієнта в його картці. Якщо всі дані заповнені, зверніться до адміністратора для перевірки шрифту з підтримкою кирилиці на сервері.", { status: error.status, data: body });
    }
    throw error;
  }
}
