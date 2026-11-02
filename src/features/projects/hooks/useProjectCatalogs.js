import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as api from "@/features/projects/api/catalogs.api";

export const catalogKeys = { all: ["project-catalogs"], list: (kind, params) => ["project-catalogs", kind, params], root: (kind) => ["project-catalogs", kind] };
export const projectCatalogKeys = {
  practices: ["project-catalogs", "practices"],
  allPracticeTags: ["project-catalogs", "practiceTags", "all"],
  practiceTags: (practiceId) => ["project-catalogs", "practiceTags", { practice_id: practiceId }],
};
export function useProjectCatalog(kind, params = {}, options = {}) { return useQuery({ queryKey: catalogKeys.list(kind, params), queryFn: () => api.getCatalog(kind, params), ...options }); }
export function usePracticeTags(practiceId, params = {}) { return useProjectCatalog("practiceTags", { ...params, practice_id: practiceId }, { enabled: Boolean(practiceId) }); }
export function useAllPracticeTags(params = {}) { return useQuery({ queryKey: [...projectCatalogKeys.allPracticeTags, params], queryFn: () => api.getAllPracticeTags(params) }); }
export function useCatalogMutations(kind) { const client = useQueryClient(); const refresh = async (_item, variables) => {
  await client.invalidateQueries({ queryKey: catalogKeys.root(kind) });
  if (kind === "practices") await client.invalidateQueries({ queryKey: ["projects"] });
  if (kind === "practiceTags") {
    const practiceId = variables?.data?.practice_id || variables?.practiceId;
    if (practiceId) await client.invalidateQueries({ queryKey: projectCatalogKeys.practiceTags(practiceId) });
    await client.invalidateQueries({ queryKey: ["projects"] });
  }
}; const remove = useMutation({ mutationFn: ({ id }) => api.deleteCatalogItem(kind, id), onSuccess: refresh, onError: (error, variables) => { if (error.status === 404) refresh(undefined, variables); } }); return { create: useMutation({ mutationFn: (data) => api.createCatalogItem(kind, data), onSuccess: refresh }), update: useMutation({ mutationFn: ({ id, data }) => api.updateCatalogItem(kind, id, data), onSuccess: refresh }), remove }; }
