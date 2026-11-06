import { Navigate } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";

export function EventsRoute({ children }) { const { hasPermission } = useAuth(); return hasPermission("events.view") || hasPermission("events.view_all") ? children : <Navigate to="/forbidden" replace />; }
