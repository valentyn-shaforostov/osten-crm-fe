import { importsPath } from "./model";

export const activityMappingFields = {
  employee: "Співробітник", client: "Клієнт", project: "Проєкт",
  activity_type: "Вид діяльності", expense_category: "Категорія витрат",
};

export const activityImportsPath = `${importsPath}/activities`;
export const activityExecutePermission = "imports.activities.execute";

export function canAccessActivityImports(hasPermission) {
  return [
    "imports.activities.prepare", "users.view", "clients.view", "projects.view", "time_entries.manage_all",
    "finances.company.view", "expense_categories.view", "tasks.view_all", "events.view_all",
  ].every(hasPermission);
}

export const activityImportInFlight = (status) => ["confirmed", "importing"].includes(status);

export function activityImportMetrics(data) {
  return [
    ["Усього активностей", data.total_rows], ["Готові до імпорту", data.ready_rows],
    ["Потребують рішення", data.needs_mapping_rows], ["Помилки", data.invalid_rows],
    ["Створено", data.counts?.imported ?? 0], ["Уже імпортовано", data.already_imported],
    ["Виключено", data.skipped_rows], ["Потенційні дублікати", data.potential_duplicates],
  ];
}

export function isHistoricalExpense(row) {
  return Boolean(row.expense_id) || ["витрата", "витрати"].includes(
    String(row.source_values?.["Тип"] ?? "").trim().toLowerCase(),
  );
}

export const duplicateIssue = "possible_work_duplicate";
export const needsDuplicateDecision = (row) => row.blocking_issues.some(({ code }) => code === duplicateIssue);

export function groupState(group) {
  if (!group.target_id) return "pending";
  return group.selection_source === "manual" || group.target_id !== group.suggested_id ? "manual" : "automatic";
}
