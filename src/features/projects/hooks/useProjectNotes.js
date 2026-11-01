import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as api from "@/features/projects/api/projects.api";
import { projectKeys } from "@/features/projects/hooks/useProjects";

export function useProjectNotes(id, params) { return useQuery({ queryKey: projectKeys.notes(id, params), queryFn: () => api.getProjectNotes(id, params), enabled: Boolean(id) }); }
export function useProjectNoteMutations(id) {
  const queryClient = useQueryClient();
  const refresh = async () => { await queryClient.invalidateQueries({ queryKey: projectKeys.notesRoot(id) }); await queryClient.invalidateQueries({ queryKey: projectKeys.historyRoot(id) }); };
  return {
    create: useMutation({ mutationFn: (data) => api.createProjectNote(id, data), onSuccess: refresh }),
    update: useMutation({ mutationFn: ({ noteId, data }) => api.updateProjectNote(id, noteId, data), onSuccess: refresh }),
    remove: useMutation({ mutationFn: (noteId) => api.deleteProjectNote(id, noteId), onSuccess: refresh }),
  };
}
