import { useEffect, useState } from "react";
import { dashboardWidgetComponents } from "./widgetRegistry";
import { useDashboardWidget } from "@/features/dashboard/hooks/useDashboard";

export function DashboardWidgetRenderer({ definition, period, onForbidden }) {
  const code = definition.code || definition.widget_code;
  const [widgetPeriod, setWidgetPeriod] = useState(code === "new_leads" ? "today" : "all");
  const supported = definition.supported_periods || [];
  const hasOwnPeriod = code === "new_leads" || code === "leads_funnel";
  const supportsDashboardPeriod = code === "financial_overview" || supported.includes(period);
  const params = hasOwnPeriod ? { period: widgetPeriod } : supportsDashboardPeriod ? { period } : undefined;
  const query = useDashboardWidget(code, params);
  useEffect(() => { if (query.error?.status === 403) onForbidden?.(); }, [query.error?.status, onForbidden]);
  const Component = dashboardWidgetComponents[code];
  if (!Component) { console.warn(`Непідтримуваний Dashboard widget: ${code}`); return null; }
  return <Component definition={definition} query={query} period={hasOwnPeriod ? widgetPeriod : period} onPeriodChange={hasOwnPeriod ? setWidgetPeriod : undefined} />;
}
