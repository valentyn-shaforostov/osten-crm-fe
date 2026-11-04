import { Navigate } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";

export function TasksRoute({ children }) {
  const { hasPermission } = useAuth();
  return hasPermission("tasks.view") || hasPermission("tasks.view_all") ? children : <Navigate to="/forbidden" replace />;
}
