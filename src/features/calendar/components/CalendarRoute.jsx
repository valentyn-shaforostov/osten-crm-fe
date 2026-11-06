import { Navigate } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";

export function CalendarRoute({ children }) {
  const { hasPermission } = useAuth();
  const allowed = ["tasks.view", "tasks.view_all", "events.view", "events.view_all"].some(hasPermission);
  return allowed ? children : <Navigate to="/forbidden" replace />;
}
