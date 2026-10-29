import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as api from "@/features/clients/api/clients.api";
import { clientQueryKeys } from "@/features/clients/hooks/useClients";

export function useClientContacts(clientId) {
  return useQuery({ queryKey: clientQueryKeys.contacts(clientId), queryFn: () => api.getClientContacts(clientId), enabled: Boolean(clientId) });
}

export function useClientContactMutations(clientId) {
  const queryClient = useQueryClient();
  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: clientQueryKeys.contacts(clientId) });
    await queryClient.invalidateQueries({ queryKey: clientQueryKeys.detail(clientId) });
  };
  return {
    create: useMutation({ mutationFn: (data) => api.createClientContact(clientId, data), onSuccess: refresh }),
    update: useMutation({ mutationFn: ({ id, data }) => api.updateClientContact(clientId, id, data), onSuccess: refresh }),
    remove: useMutation({ mutationFn: (id) => api.deleteClientContact(clientId, id), onSuccess: refresh }),
  };
}
