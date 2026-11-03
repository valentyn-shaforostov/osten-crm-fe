import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as api from "@/features/clients/api/clients.api";

export const clientQueryKeys = {
  all: ["clients"],
  lists: () => ["clients", "list"],
  list: (filters) => ["clients", "list", filters],
  detail: (id) => ["clients", "detail", id],
  contacts: (id) => ["clients", id, "contacts"],
};

export function useClients(filters, options = {}) { return useQuery({ queryKey: clientQueryKeys.list(filters), queryFn: () => api.getClients(filters), ...options }); }
export function useClient(id) { return useQuery({ queryKey: clientQueryKeys.detail(id), queryFn: () => api.getClient(id), enabled: Boolean(id) }); }

export function useClientMutations() {
  const queryClient = useQueryClient();
  const refresh = async (client) => {
    await queryClient.invalidateQueries({ queryKey: clientQueryKeys.lists() });
    if (client?.id) { await queryClient.invalidateQueries({ queryKey: clientQueryKeys.detail(client.id) }); await queryClient.invalidateQueries({ queryKey: ["invoices"] }); await queryClient.invalidateQueries({ queryKey: ["invoice-acts"] }); }
  };
  return {
    create: useMutation({ mutationFn: api.createClient, onSuccess: refresh }),
    update: useMutation({ mutationFn: ({ id, data }) => api.updateClient(id, data), onSuccess: refresh }),
    archive: useMutation({ mutationFn: api.archiveClient, onSuccess: refresh }),
    restore: useMutation({ mutationFn: api.restoreClient, onSuccess: refresh }),
  };
}
