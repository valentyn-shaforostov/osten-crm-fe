import { Navigate, Outlet, useLocation } from "react-router-dom";
import { FullPageLoader } from "@/components/common/FullPageLoader";
import { useAuth } from "@/features/auth/hooks/useAuth";

export function ProtectedRoute() {
  const location = useLocation();
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) return <FullPageLoader />;
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}
