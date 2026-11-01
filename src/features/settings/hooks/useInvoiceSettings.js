import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as api from "@/features/settings/api/invoiceSettings.api";

export const invoiceSettingsKeys = { all: ["settings", "invoices"], detail: () => ["settings", "invoices", "detail"] };
export function useInvoiceSettings() { return useQuery({ queryKey: invoiceSettingsKeys.detail(), queryFn: api.getInvoiceSettings }); }
export function useUpdateInvoiceSettings() { const client = useQueryClient(); return useMutation({ mutationFn: api.updateInvoiceSettings, onSuccess: (settings) => client.setQueryData(invoiceSettingsKeys.detail(), settings) }); }
