import { apiClient } from "@/api/client";
import { unwrap } from "@/lib/api-data";

const actPath = (projectId, invoiceId) => `/projects/${encodeURIComponent(projectId)}/invoices/${encodeURIComponent(invoiceId)}/act`;

export async function getInvoiceAct(projectId, invoiceId) { return unwrap(await apiClient.get(actPath(projectId, invoiceId)), ["act", "invoice_act"]); }
export async function createInvoiceAct(projectId, invoiceId, data) { return unwrap(await apiClient.post(actPath(projectId, invoiceId), data), ["act", "invoice_act"]); }
export async function updateInvoiceAct(projectId, invoiceId, data) { return unwrap(await apiClient.patch(actPath(projectId, invoiceId), data), ["act", "invoice_act"]); }
export async function deleteInvoiceAct(projectId, invoiceId) { await apiClient.delete(actPath(projectId, invoiceId)); }
export async function getInvoiceActPdf(projectId, invoiceId) { return apiClient.get(`${actPath(projectId, invoiceId)}/pdf`, { responseType: "blob" }); }
