import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as api from "@/features/invoices/api/invoices.api";
import { projectKeys } from "@/features/projects/hooks/useProjects";

export const invoiceKeys = {
  all: ["invoices"], globalLists: () => ["invoices", "global-list"], globalList: (filters) => ["invoices", "global-list", filters], project: (projectId) => ["invoices", projectId], list: (projectId, filters) => ["invoices", projectId, "list", filters],
  detail: (projectId, invoiceId) => ["invoices", projectId, "detail", invoiceId], summary: (projectId) => ["invoices", projectId, "summary"],
};

export function useInvoices(projectId, filters, enabled) { return useQuery({ queryKey: invoiceKeys.list(projectId, filters), queryFn: () => api.getInvoices(projectId, filters), enabled: Boolean(projectId) && enabled }); }
export function useAllInvoices(filters, enabled = true) { return useQuery({ queryKey: invoiceKeys.globalList(filters), queryFn: () => api.getAllInvoices(filters), enabled }); }
export function useInvoice(projectId, invoiceId, enabled) { return useQuery({ queryKey: invoiceKeys.detail(projectId, invoiceId), queryFn: () => api.getInvoice(projectId, invoiceId), enabled: Boolean(projectId && invoiceId) && enabled }); }
export function useFinanceSummary(projectId, enabled) { return useQuery({ queryKey: invoiceKeys.summary(projectId), queryFn: () => api.getFinanceSummary(projectId), enabled: Boolean(projectId) && enabled }); }

export function useMarkInvoicePaid() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ projectId, invoiceId, amount }) => api.updateInvoice(projectId, invoiceId, { paid_amount: amount }),
    onSuccess: async (_invoice, { projectId }) => {
      await client.invalidateQueries({ queryKey: invoiceKeys.project(projectId) });
      await client.invalidateQueries({ queryKey: invoiceKeys.globalLists() });
      await client.invalidateQueries({ queryKey: projectKeys.historyRoot(projectId) });
    },
  });
}

export function useInvoiceMutations(projectId) {
  const client = useQueryClient();
  const refresh = async () => { await client.invalidateQueries({ queryKey: invoiceKeys.project(projectId) }); await client.invalidateQueries({ queryKey: invoiceKeys.globalLists() }); await client.invalidateQueries({ queryKey: projectKeys.historyRoot(projectId) }); };
  return {
    create: useMutation({ mutationFn: (data) => api.createInvoice(projectId, data), onSuccess: refresh }),
    update: useMutation({ mutationFn: ({ invoiceId, data }) => api.updateInvoice(projectId, invoiceId, data), onSuccess: refresh }),
    remove: useMutation({ mutationFn: (invoiceId) => api.deleteInvoice(projectId, invoiceId), onSuccess: refresh }),
    pdf: useMutation({ mutationFn: (invoiceId) => api.getInvoicePdf(projectId, invoiceId) }),
  };
}
