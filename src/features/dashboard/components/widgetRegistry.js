import { MyTasksTodayWidget, MyOverdueTasksWidget, MyEventsTodayWidget, UpcomingHearingsWidget, MyActiveProjectsWidget } from "./widgets/ListWidgets";
import { MyWorkTimeWidget, TeamWorkloadWidget, TeamWorkStatusWidget, NewLeadsWidget, LeadsFunnelWidget, LeadSourcesWidget, FinancialOverviewWidget, UnpaidInvoicesWidget } from "./widgets/AnalyticsWidgets";
import { WeeklyCalendarWidget } from "./widgets/WeeklyCalendarWidget";

export const dashboardWidgetComponents = {
  my_tasks_today: MyTasksTodayWidget, my_overdue_tasks: MyOverdueTasksWidget,
  my_events_today: MyEventsTodayWidget, my_upcoming_hearings: UpcomingHearingsWidget,
  my_active_projects: MyActiveProjectsWidget, my_work_time: MyWorkTimeWidget,
  weekly_calendar: WeeklyCalendarWidget, team_workload: TeamWorkloadWidget,
  team_work_status: TeamWorkStatusWidget, new_leads: NewLeadsWidget,
  leads_funnel: LeadsFunnelWidget, lead_sources: LeadSourcesWidget,
  financial_overview: FinancialOverviewWidget, unpaid_invoices: UnpaidInvoicesWidget,
};
export const fullWidthWidgets = new Set(["weekly_calendar", "leads_funnel", "unpaid_invoices"]);
export const halfWidthWidgets = new Set(["team_workload", "team_work_status", "lead_sources", "my_work_time", "financial_overview"]);
