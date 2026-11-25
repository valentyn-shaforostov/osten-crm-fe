import { Navigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";

export function LegacyCatalogRoute({ feature, children }) {
  const [params] = useSearchParams();
  const { hasPermission } = useAuth();
  return params.get("view") === "catalogs" && hasPermission(`${feature}.view`) && hasPermission(`${feature}.manage_catalogs`)
    ? <Navigate to={`/settings/${feature}`} replace />
    : children;
}
