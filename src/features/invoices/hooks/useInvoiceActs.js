import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as api from "@/features/invoices/api/invoiceActs.api";
import { invoiceKeys } from "@/features/invoices/hooks/useInvoices";
import { projectKeys } from "@/features/projects/hooks/useProjects";

export const invoiceActKeys = { all: ["invoice-acts"], detail: (projectId, invoiceId) => ["invoice-acts", projectId, invoiceId] };

export function useInvoiceAct(projectId, invoiceId, enabled = true) {
  return useQuery({ queryKey: invoiceActKeys.detail(projectId, invoiceId), queryFn: () => api.getInvoiceAct(projectId, invoiceId), enabled: Boolean(projectId && invoiceId && enabled), retry: (count, error) => error?.status !== 404 && count < 2 });
}

export function useInvoiceActMutations(projectId, invoiceId) {
  const client = useQueryClient();
  const refresh = async () => { await client.invalidateQueries({ queryKey: invoiceActKeys.detail(projectId, invoiceId) }); await client.invalidateQueries({ queryKey: invoiceKeys.project(projectId) }); await client.invalidateQueries({ queryKey: projectKeys.historyRoot(projectId) }); };
  return {
    create: useMutation({ mutationFn: (data) => api.createInvoiceAct(projectId, invoiceId, data), onSuccess: refresh }),
    update: useMutation({ mutationFn: (data) => api.updateInvoiceAct(projectId, invoiceId, data), onSuccess: refresh }),
    remove: useMutation({ mutationFn: () => api.deleteInvoiceAct(projectId, invoiceId), onSuccess: async () => { client.setQueryData(invoiceActKeys.detail(projectId, invoiceId), undefined); await refresh(); } }),
    pdf: useMutation({ mutationFn: () => api.getInvoiceActPdf(projectId, invoiceId) }),
  };
}
