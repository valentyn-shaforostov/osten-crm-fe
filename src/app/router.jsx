import { createBrowserRouter } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { ProtectedRoute } from "@/features/auth/components/ProtectedRoute";
import { LoginPage } from "@/features/auth/pages/LoginPage";
import { AcceptInvitationPage } from "@/features/auth/pages/AcceptInvitationPage";
import { ForgotPasswordPage } from "@/features/auth/pages/ForgotPasswordPage";
import { ResetPasswordPage } from "@/features/auth/pages/ResetPasswordPage";
import { SecuritySettingsPage } from "@/features/auth/pages/SecuritySettingsPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { ForbiddenPage } from "@/pages/ForbiddenPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { UsersPage } from "@/features/users/pages/UsersPage";
import { UserDetailsPage } from "@/features/users/pages/UserDetailsPage";
import { RolesPage } from "@/features/roles/pages/RolesPage";
import { RoleDetailsPage } from "@/features/roles/pages/RoleDetailsPage";
import { ClientsPage } from "@/features/clients/pages/ClientsPage";
import { ClientDetailsPage } from "@/features/clients/pages/ClientDetailsPage";
import { ProjectsPage } from "@/features/projects/pages/ProjectsPage";
import { ProjectDetailsPage } from "@/features/projects/pages/ProjectDetailsPage";
import { InvoicesPage } from "@/features/invoices/pages/InvoicesPage";
import { InvoiceSettingsPage } from "@/features/settings/pages/InvoiceSettingsPage";
import { LeadsPage } from "@/features/leads/pages/LeadsPage";
import { LeadDetailsPage } from "@/features/leads/pages/LeadDetailsPage";
import { TasksPage } from "@/features/tasks/pages/TasksPage";
import { TaskDetailsPage } from "@/features/tasks/pages/TaskDetailsPage";
import { TasksRoute } from "@/features/tasks/components/TasksRoute";
import { ActivitiesPage } from "@/features/activities/pages/ActivitiesPage";

export const router = createBrowserRouter([
  {
    element: <AuthLayout />,
    children: [
      { path: "/login", element: <LoginPage /> },
      { path: "/forgot-password", element: <ForgotPasswordPage /> },
      { path: "/reset-password", element: <ResetPasswordPage /> },
      { path: "/accept-invitation", element: <AcceptInvitationPage /> },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: "/", element: <DashboardPage /> },
          { path: "/settings/security", element: <SecuritySettingsPage /> },
          { path: "/forbidden", element: <ForbiddenPage /> },
          { path: "/users", element: <ProtectedRoute permission="users.view"><UsersPage /></ProtectedRoute> },
          { path: "/users/:userId", element: <ProtectedRoute permission="users.view"><UserDetailsPage /></ProtectedRoute> },
          { path: "/settings/roles", element: <ProtectedRoute permission="roles.manage"><RolesPage /></ProtectedRoute> },
          { path: "/settings/roles/:roleId", element: <ProtectedRoute permission="roles.manage"><RoleDetailsPage /></ProtectedRoute> },
          { path: "/settings/invoices", element: <ProtectedRoute permission="invoices.manage"><InvoiceSettingsPage /></ProtectedRoute> },
          { path: "/clients", element: <ProtectedRoute permission="clients.view"><ClientsPage /></ProtectedRoute> },
          { path: "/clients/:clientId", element: <ProtectedRoute permission="clients.view"><ClientDetailsPage /></ProtectedRoute> },
          { path: "/leads", element: <ProtectedRoute permission="leads.view"><LeadsPage /></ProtectedRoute> },
          { path: "/leads/:leadId", element: <ProtectedRoute permission="leads.view"><LeadDetailsPage /></ProtectedRoute> },
          { path: "/projects", element: <ProtectedRoute permission="projects.view"><ProjectsPage /></ProtectedRoute> },
          { path: "/projects/:projectId", element: <ProtectedRoute permission="projects.view"><ProjectDetailsPage /></ProtectedRoute> },
          { path: "/tasks", element: <TasksRoute><TasksPage /></TasksRoute> },
          { path: "/tasks/:taskId", element: <TasksRoute><TaskDetailsPage /></TasksRoute> },
          { path: "/activities", element: <ProtectedRoute permission="tasks.track_time"><ActivitiesPage /></ProtectedRoute> },
          { path: "/invoices", element: <ProtectedRoute permission="projects.view"><ProtectedRoute permission="invoices.manage"><InvoicesPage /></ProtectedRoute></ProtectedRoute> },
        ],
      },
    ],
  },
  { path: "*", element: <NotFoundPage /> },
]);
