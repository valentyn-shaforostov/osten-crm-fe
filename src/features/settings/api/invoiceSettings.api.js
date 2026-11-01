import { apiClient } from "@/api/client";
import { endpoints } from "@/api/endpoints";
import { unwrap } from "@/lib/api-data";

export async function getInvoiceSettings() { return unwrap(await apiClient.get(endpoints.invoiceSettings), ["settings", "invoice_settings"]); }
export async function updateInvoiceSettings(data) { return unwrap(await apiClient.patch(endpoints.invoiceSettings, data), ["settings", "invoice_settings"]); }
