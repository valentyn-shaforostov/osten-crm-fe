import { useUser, useUsers } from "@/features/users/hooks/useUsers";

export function useAssignmentOptions(id, embedded) {
  const active = useUsers({ is_active: true, page: 1, page_size: 100, sort: "last_name", order: "asc" }).data?.items || [];
  const existing = useUser(embedded || active.some((item) => item.id === id) ? undefined : id).data || embedded;
  const options = active.filter((item) => item.is_active !== false || item.id === id);
  return id && !options.some((item) => item.id === id) ? [{ ...existing, id }, ...options] : options;
}
