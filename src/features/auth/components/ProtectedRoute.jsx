import { Navigate, Outlet, useLocation } from "react-router-dom";
import { FullPageLoader } from "@/components/common/FullPageLoader";
import { useAuth } from "@/features/auth/hooks/useAuth";

export function ProtectedRoute({ permission, children }) {
  const location = useLocation();
  const { isAuthenticated, isLoading, hasPermission } = useAuth();

  if (isLoading) return <FullPageLoader />;
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location }} />;
  if (permission && !hasPermission(permission)) return <Navigate to="/forbidden" replace />;
  return children ?? <Outlet />;
}
