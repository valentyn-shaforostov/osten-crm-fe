import { lazy, Suspense } from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";
import { BrandLoader } from "@/components/common/BrandLoader";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { ProtectedRoute } from "@/features/auth/components/ProtectedRoute";
import { ActivitiesRoute } from "@/features/activities/components/ActivitiesRoute";
import { TasksRoute } from "@/features/tasks/components/TasksRoute";
import { EventsRoute } from "@/features/events/components/EventsRoute";
import { CalendarRoute } from "@/features/calendar/components/CalendarRoute";

import { SettingsLayout } from "@/features/settings/components/SettingsNavigation";
import { LegacyCatalogRoute } from "@/features/settings/components/LegacyCatalogRoute";

// The router owns these lazy imports so route boundaries are preserved during navigation.
/* eslint-disable react-refresh/only-export-components */
const AppLayout = lazy(() => import("@/components/layout/AppLayout").then((module) => ({ default: module.AppLayout })));
const ClientImportsPage = lazy(() => import("@/features/imports/ClientImportsPage").then((module) => ({ default: module.ClientImportsPage })));
const ActivityImportsPage = lazy(() => import("@/features/imports/ActivityImportsPage").then((module) => ({ default: module.ActivityImportsPage })));
const WorkImportsPage = lazy(() => import("@/features/imports/WorkImportsPage").then((module) => ({ default: module.WorkImportsPage })));
const ImportsPage = lazy(() => import("@/features/imports/ImportsPage").then((module) => ({ default: module.ImportsPage })));
const FinancesPage = lazy(() => import("@/features/finances/pages/FinancesPage").then((module) => ({ default: module.FinancesPage })));
const ReportsPage = lazy(() => import("@/features/reports/pages/ReportsPage").then((module) => ({ default: module.ReportsPage })));
const LoginPage = lazy(() => import("@/features/auth/pages/LoginPage").then((module) => ({ default: module.LoginPage })));
const AcceptInvitationPage = lazy(() => import("@/features/auth/pages/AcceptInvitationPage").then((module) => ({ default: module.AcceptInvitationPage })));
const ForgotPasswordPage = lazy(() => import("@/features/auth/pages/ForgotPasswordPage").then((module) => ({ default: module.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import("@/features/auth/pages/ResetPasswordPage").then((module) => ({ default: module.ResetPasswordPage })));
const SecuritySettingsPage = lazy(() => import("@/features/auth/pages/SecuritySettingsPage").then((module) => ({ default: module.SecuritySettingsPage })));
const DashboardPage = lazy(() => import("@/pages/DashboardPage").then((module) => ({ default: module.DashboardPage })));
const ForbiddenPage = lazy(() => import("@/pages/ForbiddenPage").then((module) => ({ default: module.ForbiddenPage })));
const NotFoundPage = lazy(() => import("@/pages/NotFoundPage").then((module) => ({ default: module.NotFoundPage })));
const UsersPage = lazy(() => import("@/features/users/pages/UsersPage").then((module) => ({ default: module.UsersPage })));
const UserDetailsPage = lazy(() => import("@/features/users/pages/UserDetailsPage").then((module) => ({ default: module.UserDetailsPage })));
const RolesPage = lazy(() => import("@/features/roles/pages/RolesPage").then((module) => ({ default: module.RolesPage })));
const RoleDetailsPage = lazy(() => import("@/features/roles/pages/RoleDetailsPage").then((module) => ({ default: module.RoleDetailsPage })));
const ClientsPage = lazy(() => import("@/features/clients/pages/ClientsPage").then((module) => ({ default: module.ClientsPage })));
const ClientDetailsPage = lazy(() => import("@/features/clients/pages/ClientDetailsPage").then((module) => ({ default: module.ClientDetailsPage })));
const ProjectsPage = lazy(() => import("@/features/projects/pages/ProjectsPage").then((module) => ({ default: module.ProjectsPage })));
const ProjectDetailsPage = lazy(() => import("@/features/projects/pages/ProjectDetailsPage").then((module) => ({ default: module.ProjectDetailsPage })));
const InvoicesPage = lazy(() => import("@/features/invoices/pages/InvoicesPage").then((module) => ({ default: module.InvoicesPage })));
const InvoiceSettingsPage = lazy(() => import("@/features/settings/pages/InvoiceSettingsPage").then((module) => ({ default: module.InvoiceSettingsPage })));
const LeadsPage = lazy(() => import("@/features/leads/pages/LeadsPage").then((module) => ({ default: module.LeadsPage })));
const LeadDetailsPage = lazy(() => import("@/features/leads/pages/LeadDetailsPage").then((module) => ({ default: module.LeadDetailsPage })));
const TasksPage = lazy(() => import("@/features/tasks/pages/TasksPage").then((module) => ({ default: module.TasksPage })));
const TaskDetailsPage = lazy(() => import("@/features/tasks/pages/TaskDetailsPage").then((module) => ({ default: module.TaskDetailsPage })));
const ActivityDetailsPage = lazy(() => import("@/features/activities/pages/ActivityDetailsPage").then((module) => ({ default: module.ActivityDetailsPage })));
const ActivityTypesPage = lazy(() => import("@/features/activities/pages/ActivityTypesPage").then((module) => ({ default: module.ActivityTypesPage })));
const ActivitiesPage = lazy(() => import("@/features/activities/pages/ActivitiesPage").then((module) => ({ default: module.ActivitiesPage })));
const EventsPage = lazy(() => import("@/features/events/pages/EventsPage").then((module) => ({ default: module.EventsPage })));
const EventDetailsPage = lazy(() => import("@/features/events/pages/EventDetailsPage").then((module) => ({ default: module.EventDetailsPage })));
const EventTypesPage = lazy(() => import("@/features/events/pages/EventTypesPage").then((module) => ({ default: module.EventTypesPage })));
const CalendarPage = lazy(() => import("@/features/calendar/pages/CalendarPage").then((module) => ({ default: module.CalendarPage })));
const LeadCatalogs = lazy(() => import("@/features/leads/components/LeadCatalogs").then((module) => ({ default: module.LeadCatalogs })));
const ProjectCatalogsPage = lazy(() => import("@/features/projects/pages/ProjectCatalogsPage").then((module) => ({ default: module.ProjectCatalogsPage })));
const ExpenseCategoriesPage = lazy(() => import("@/features/finances/pages/ExpenseCategoriesPage").then((module) => ({ default: module.ExpenseCategoriesPage })));
/* eslint-enable react-refresh/only-export-components */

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
        element: <Suspense fallback={<BrandLoader />}><AppLayout /></Suspense>,
        children: [
          { path: "/", element: <DashboardPage /> },
          { path: "/dashboard", element: <Navigate to="/" replace /> },
          { path: "/finances", element: <FinancesPage /> },
          { path: "/finances/:financeTab", element: <FinancesPage /> },
          { path: "/reports", element: <ReportsPage /> },
          { path: "/reports/:reportType", element: <ReportsPage /> },
          { path: "/reports/:reportType/:reportId", element: <ReportsPage /> },
          { path: "/settings/security", element: <SecuritySettingsPage /> },
          { path: "/forbidden", element: <ForbiddenPage /> },
          {
            path: "/users",
            element: (
              <ProtectedRoute permission="users.view">
                <UsersPage />
              </ProtectedRoute>
            ),
          },
          {
            path: "/users/:userId",
            element: (
              <ProtectedRoute permission="users.view">
                <UserDetailsPage />
              </ProtectedRoute>
            ),
          },
          {
            path: "/settings",
            element: <SettingsLayout />,
            children: [
              { index: true, element: <SettingsLayout index /> },
              { path: "activity-types", element: <ActivitiesRoute catalog><ActivityTypesPage /></ActivitiesRoute> },
              { path: "imports/clients/:batchId?", element: <ClientImportsPage /> },
              { path: "imports/tasks-events/:batchId?", element: <WorkImportsPage /> },
              { path: "imports/activities/:batchId?", element: <ActivityImportsPage /> },
              { path: "imports/:batchId?", element: <ImportsPage /> },
              { path: "leads", element: (
                <ProtectedRoute permission="leads.view">
                  <ProtectedRoute permission="leads.manage_catalogs"><LeadCatalogs /></ProtectedRoute>
                </ProtectedRoute>
              ) },
              { path: "projects", element: (
                <ProtectedRoute permission="projects.view">
                  <ProtectedRoute permission="projects.manage_catalogs"><ProjectCatalogsPage /></ProtectedRoute>
                </ProtectedRoute>
              ) },
              { path: "events/types", element: <ProtectedRoute permission="events.manage_catalogs"><EventTypesPage /></ProtectedRoute> },
              { path: "event-types", element: <Navigate to="/settings/events/types" replace /> },
              { path: "expense-categories", element: (
                <ProtectedRoute permission="expense_categories.view">
                  <ProtectedRoute permission="expense_categories.manage"><ExpenseCategoriesPage /></ProtectedRoute>
                </ProtectedRoute>
              ) },
              { path: "invoices", element: <ProtectedRoute permission="invoices.manage"><InvoiceSettingsPage /></ProtectedRoute> },
              { path: "roles", element: <ProtectedRoute permission="roles.manage"><RolesPage /></ProtectedRoute> },
              { path: "roles/:roleId", element: <ProtectedRoute permission="roles.manage"><RoleDetailsPage /></ProtectedRoute> },
              { path: "dashboard", element: <Navigate to="/" replace /> },
            ],
          },
          {
            path: "/clients",
            element: (
              <ProtectedRoute permission="clients.view">
                <ClientsPage />
              </ProtectedRoute>
            ),
          },
          {
            path: "/clients/:clientId",
            element: (
              <ProtectedRoute permission="clients.view">
                <ClientDetailsPage />
              </ProtectedRoute>
            ),
          },
          {
            path: "/leads",
            element: (
              <LegacyCatalogRoute feature="leads">
                <ProtectedRoute permission="leads.view"><LeadsPage /></ProtectedRoute>
              </LegacyCatalogRoute>
            ),
          },
          {
            path: "/leads/:leadId",
            element: (
              <ProtectedRoute permission="leads.view">
                <LeadDetailsPage />
              </ProtectedRoute>
            ),
          },
          {
            path: "/projects",
            element: (
              <LegacyCatalogRoute feature="projects">
                <ProtectedRoute permission="projects.view"><ProjectsPage /></ProtectedRoute>
              </LegacyCatalogRoute>
            ),
          },
          {
            path: "/projects/:projectId",
            element: (
              <ProtectedRoute permission="projects.view">
                <ProjectDetailsPage />
              </ProtectedRoute>
            ),
          },
          {
            path: "/tasks",
            element: (
              <TasksRoute>
                <TasksPage />
              </TasksRoute>
            ),
          },
          {
            path: "/tasks/:taskId",
            element: (
              <TasksRoute>
                <TaskDetailsPage />
              </TasksRoute>
            ),
          },
          {
            path: "/activities",
            element: (
              <ActivitiesRoute><ActivitiesPage /></ActivitiesRoute>
            ),
          },
          { path: "/activities/:activityId", element: <ActivitiesRoute><ActivityDetailsPage /></ActivitiesRoute> },
          {
            path: "/events",
            element: (
              <EventsRoute>
                <EventsPage />
              </EventsRoute>
            ),
          },
          {
            path: "/events/:eventId",
            element: (
              <EventsRoute>
                <EventDetailsPage />
              </EventsRoute>
            ),
          },
          {
            path: "/calendar",
            element: (
              <CalendarRoute>
                <CalendarPage />
              </CalendarRoute>
            ),
          },
          {
            path: "/invoices",
            element: (
              <ProtectedRoute permission="projects.view">
                <ProtectedRoute permission="invoices.manage">
                  <InvoicesPage />
                </ProtectedRoute>
              </ProtectedRoute>
            ),
          },
        ],
      },
    ],
  },
  { path: "*", element: <NotFoundPage /> },
]);
