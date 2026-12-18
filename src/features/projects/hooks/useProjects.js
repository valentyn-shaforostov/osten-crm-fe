import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as api from "@/features/projects/api/projects.api";

export const projectKeys = {
  all: ["projects"], lists: () => ["projects", "list"], list: (filters) => ["projects", "list", filters],
  detail: (id) => ["projects", "detail", id], notes: (id, params) => ["projects", id, "notes", params],
  notesRoot: (id) => ["projects", id, "notes"], history: (id, params) => ["projects", id, "history", params], historyRoot: (id) => ["projects", id, "history"],
};

export function useProjects(filters, { excludeCompleted = false } = {}) {
  const key = projectKeys.list(filters);
  return useQuery({
    queryKey: excludeCompleted ? [...key, "without-completed"] : key,
    queryFn: ({ signal }) => (excludeCompleted ? api.getUnfinishedProjects : api.getProjects)(filters, { signal }),
  });
}
export function useProject(id) { return useQuery({ queryKey: projectKeys.detail(id), queryFn: () => api.getProject(id), enabled: Boolean(id) }); }
export function useProjectHistory(id, params) { return useQuery({ queryKey: projectKeys.history(id, params), queryFn: () => api.getProjectHistory(id, params), enabled: Boolean(id) }); }

export function useProjectMutations() {
  const queryClient = useQueryClient();
  const refresh = async (project, variables) => {
    const id = project?.id || variables?.id || variables;
    await queryClient.invalidateQueries({ queryKey: projectKeys.lists() });
    if (id) { await queryClient.invalidateQueries({ queryKey: projectKeys.detail(id) }); await queryClient.invalidateQueries({ queryKey: projectKeys.historyRoot(id) }); }
  };
  return {
    create: useMutation({ mutationFn: api.createProject, onSuccess: refresh }),
    update: useMutation({ mutationFn: ({ id, data }) => api.updateProject(id, data), onSuccess: refresh }),
    status: useMutation({ mutationFn: ({ id, status }) => api.updateProjectStatus(id, status), onSuccess: refresh }),
    archive: useMutation({ mutationFn: api.archiveProject, onSuccess: refresh }),
    restore: useMutation({ mutationFn: api.restoreProject, onSuccess: refresh }),
  };
}
