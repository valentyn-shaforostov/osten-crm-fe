import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as api from "@/features/projects/api/catalogs.api";

export const catalogKeys = { all: ["project-catalogs"], list: (kind, params) => ["project-catalogs", kind, params], root: (kind) => ["project-catalogs", kind] };
export function useProjectCatalog(kind, params = {}) { return useQuery({ queryKey: catalogKeys.list(kind, params), queryFn: () => api.getCatalog(kind, params) }); }
export function useCatalogMutations(kind) { const client = useQueryClient(); const refresh = () => client.invalidateQueries({ queryKey: catalogKeys.root(kind) }); return { create: useMutation({ mutationFn: (data) => api.createCatalogItem(kind, data), onSuccess: refresh }), update: useMutation({ mutationFn: ({ id, data }) => api.updateCatalogItem(kind, id, data), onSuccess: refresh }) }; }
