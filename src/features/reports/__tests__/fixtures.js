export const userId = "11111111-1111-4111-8111-111111111111";
export const projectId = "22222222-2222-4222-8222-222222222222";
export const entryId = "33333333-3333-4333-8333-333333333333";
export const clientId = "44444444-4444-4444-8444-444444444444";
export const period = {
  date_from: "2026-11-01",
  date_to: "2026-11-30",
  timezone: "Europe/Kyiv",
};
export const rangeQuery = "date_from=2026-11-01&date_to=2026-11-30";
export const reference = { id: userId, name: "Олена Коваль" };
export const total = { total_seconds: 10804, total_hours: "3.00" };
export const summary = {
  period,
  summary: {
    ...total,
    entries_count: 2,
    employees_count: 1,
    projects_count: 1,
  },
  by_day: [{ ...total, date: "2026-11-17" }],
  by_employee: [{ ...total, user_id: userId, user_name: reference.name }],
  by_project: [
    { ...total, project_id: projectId, project_name: "Судовий супровід" },
  ],
};
export const entry = {
  time_entry_id: entryId,
  work_date: "2026-11-17",
  user: reference,
  client: { id: clientId, name: "Клієнт А" },
  project: { id: projectId, name: "Судовий супровід" },
  task: null,
  activity: { id: entryId, description: "Підготовка документів" },
  description: "Позовна заява",
  started_at: "2026-11-17T08:00:00Z",
  ended_at: "2026-11-17T09:00:02Z",
  duration_seconds: 3602,
  duration_hours: "1.00",
};
export const entries = {
  items: [
    entry,
    { ...entry, time_entry_id: "55555555-5555-4555-8555-555555555555" },
  ],
  total: 51,
  page: 1,
  page_size: 25,
  totals: total,
};
export const employee = {
  user_id: userId,
  user_name: reference.name,
  period,
  time: {
    actual_seconds: 10804,
    actual_hours: "3.00",
    target_minutes_per_day: 60,
    working_days: 21,
    target_hours: "2.00",
    completion_percent: "150.01",
  },
  tasks: { completed_count: 4, in_progress_count: 2, overdue_count: null },
};
export const employeeDetail = {
  user: reference,
  summary: employee.time,
  tasks: employee.tasks,
  by_day: [
    {
      date: "2026-11-17",
      actual_seconds: 10804,
      actual_hours: "3.00",
      target_hours: "2.00",
    },
  ],
  by_project: summary.by_project,
};
export const project = {
  project_id: projectId,
  project_name: "Судовий супровід",
  client: entry.client,
  manager: reference,
  status: "in_progress",
  time: total,
  employees_count: 1,
  tasks: { total_count: 5, completed_count: 4, open_count: 1 },
  events: { completed_count: 2 },
};
export const projectDetail = {
  project: {
    id: projectId,
    name: project.project_name,
    status: project.status,
  },
  client: entry.client,
  summary: {
    ...total,
    employees_count: 1,
    tasks_count: 5,
    completed_tasks_count: 4,
    completed_events_count: 2,
  },
  by_employee: summary.by_employee,
  by_day: summary.by_day,
  by_task: [{ ...total, task_id: null, task_title: null }],
};
export const event = {
  event_id: entryId,
  title: "Судове засідання",
  event_type: entryId,
  event_type_name: "Засідання",
  status: "postponed",
  project_id: projectId,
  responsible_user_id: userId,
  starts_at: "2026-11-17T08:00:00Z",
  reschedule_count: 3,
};
export const lead = {
  lead_id: entryId,
  created_at: "2026-11-17T08:00:00Z",
  source: "social",
  stage: "new",
  status_group: "client",
  responsible_user_id: null,
  converted_to_client: true,
  exclusion_reason: null,
};
export const invoice = {
  invoice_id: entryId,
  invoice_number: "INV-1",
  invoice_date: "2026-11-17",
  project_id: projectId,
  client_id: clientId,
  currency: "UAH",
  amount: "50000.00",
  payment_status: "partially_paid",
  paid_amount: "10000.00",
  outstanding_amount: "40000.00",
};
export const currency = {
  currency: "UAH",
  invoices_count: 2,
  invoiced_amount: "50000.00",
  fully_paid_invoices_count: 0,
  partially_paid_invoices_count: 1,
  unpaid_invoices_count: 1,
  confirmed_paid_amount: "10000.00",
  confirmed_outstanding_amount: "40000.00",
};
export const page = (items) => ({
  items,
  total: items.length,
  page: 1,
  page_size: 25,
});
export const reports = {
  time: summary,
  "time/entries": entries,
  employees: page([employee]),
  [`employees/${userId}`]: employeeDetail,
  projects: page([project]),
  [`projects/${projectId}`]: projectDetail,
  events: {
    ...page([event]),
    summary: {
      total_events: 1,
      planned_events: 0,
      completed_events: 0,
      postponed_events: 1,
      canceled_events: 0,
      reschedule_operations: 3,
    },
    by_type: [{ event_type: entryId, event_type_name: "Засідання", count: 1 }],
  },
  leads: {
    ...page([lead]),
    summary: {
      incoming_count: 4,
      technical_excluded_count: 1,
      created_count: 3,
      converted_count: 1,
      refused_count: 1,
      conversion_percent: "33.33",
    },
    by_source: [{ source: "social", count: 3 }],
    by_stage: [{ stage: "new", count: 3 }],
    by_responsible: [{ user_id: null, user_name: null, count: 3 }],
    by_refusal_reason: [{ reason: "Вартість", count: 1 }],
  },
  finances: {
    ...page([invoice]),
    summary_by_currency: [
      currency,
      { ...currency, currency: "USD", invoiced_amount: "100.00" },
    ],
  },
  [`projects/${projectId}/client-report`]: {
    report_type: "client_work_report",
    generated_at: "2026-11-17T10:00:00Z",
    period,
    client: { name: "Клієнт А" },
    project: { name: project.project_name },
    organization: { name: "ОСТЕН" },
    items: [
      {
        date: "2026-11-17",
        description: "Юридичний супровід",
        duration_seconds: 10804,
        duration_hours: "3.00",
        employee_name: null,
      },
    ],
    totals: total,
  },
};
export const permissions = [
  "reports.time.view_all",
  "reports.employees.view",
  "reports.projects.view",
  "reports.events.view",
  "reports.leads.view",
  "reports.finances.view",
  "reports.export_internal",
  "reports.export_client",
  "leads.view",
];
export const authUser = {
  id: userId,
  permissions,
  role: { code: "custom" },
  email: "user@example.test",
};
