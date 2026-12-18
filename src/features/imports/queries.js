import { useQuery } from "@tanstack/react-query";
import { readImport, readProjectImportRows } from "./api";

export function useImportRead(id, view, params, enabled = true, revision) {
  return useQuery({
    queryKey: revision === undefined ? ["imports", id, view, params] : ["imports", id, view, params, revision],
    queryFn: ({ signal }) => readImport(id, view, params, signal),
    enabled, retry: false,
  });
}

export function useProjectImportRows(id, revision, enabled) {
  return useQuery({
    queryKey: ["imports", id, "project-rows", revision],
    queryFn: ({ signal }) => readProjectImportRows(id, revision, signal),
    enabled, retry: false, staleTime: Infinity,
  });
}
