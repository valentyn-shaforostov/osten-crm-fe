import { Navigate } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { canViewActivities } from "../utils/activity";

export function ActivitiesRoute({ children, catalog = false }) {
  const { hasPermission } = useAuth();
  return canViewActivities(hasPermission) || (catalog && hasPermission("time_entries.create"))
    ? children : <Navigate to="/forbidden" replace />;
}
