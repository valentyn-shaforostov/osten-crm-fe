import { apiClient } from "@/api/client";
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
export async function getInvoicePdf(projectId, invoiceId) { return apiClient.get(`${invoicePath(projectId, invoiceId)}/pdf`, { responseType: "blob" }); }
