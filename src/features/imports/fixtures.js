export const batchId = "11111111-1111-4111-8111-111111111111";
export const projectId = "22222222-2222-4222-8222-222222222222";
export const targetId = "33333333-3333-4333-8333-333333333333";
export const groupId = "a".repeat(64);

export const statistics = {
  total_rows: 25, valid_rows: 25, ready_rows: 23, invalid_rows: 0,
  new_clients: 0, existing_clients: 1, exception_rows: 1, duplicate_rows: 0, skipped_rows: 1, needs_mapping_rows: 1, unresolved_rows: 1,
};
export const batch = {
  id: batchId, owner_id: targetId, kind: "projects", format: "legacy_projects_v1",
  source: "legacy-crm", filename: "Історичні проєкти.xlsx", status: "needs_mapping",
  created_at: "2026-12-01T09:00:00Z", revision: 0, confirmed_at: null, statistics,
  rules: { confirm_start_date: true, initiator_from_manager: true, billable_policy: "model_default" },
};
export const row = {
  excel_row: 2, external_id: "TEST-2001", status: "needs_mapping",
  source_values: {
    "Назва": "Навчальний проєкт", "Клієнт": "ТОВ «Приклад»", "Керівник проєкту": "Олена Тестова",
    "Ініціатор проєкту": "Ігор Приклад", "Практика": "Консалтинг", "Теги": "А2.2 · Супровід",
    "Дата": "2022-02-03", "Статус": "Новий",
  },
  draft: { name: "Навчальний проєкт", start_date: null, status: "new", description: null, advance: "-21300.00", advance_currency: "UAH" },
  transformations: [], errors: [], warnings: [{ code: "negative_advance", column: "Передплата по проєкту" }], override: {},
};
export const group = {
  group_id: groupId, field: "client", source_value: "ТОВ «Приклад»", source_practice: null,
  row_count: 3, target_id: null, candidate_count: 2, suggested_id: null,
  candidates: [
    { id: targetId, name: "ТОВ «Приклад»", available: true, match: "exact" },
    { id: projectId, name: "ТОВ «Приклад Плюс»", available: true, match: "variant" },
  ],
};
export const confirmed = {
  batch_id: batchId, revision: 1, status: "confirmed", total_rows: 25,
  created: 0, already_imported: 0, skipped: 1, errors: 0, remaining: 24,
  active_until: null, can_execute: true, requires_confirmation: false,
};
export const completed = { ...confirmed, status: "completed", created: 23, already_imported: 1, remaining: 0, can_execute: false };
export const outcome = { excel_row: 2, external_id: row.external_id, status: "imported", project_id: projectId, error_code: null, issues: [] };

export const preparedRow = {
  ...row,
  status: "ready",
  source_values: { ...row.source_values, "Ініціатор проєкту": "" },
  draft: {
    ...row.draft, client_id: targetId, manager_id: targetId, initiator_id: targetId,
    practice_id: projectId, tag_ids: [projectId], start_date: "2022-02-03", description: "Синтетичний опис",
  },
  blocking_issues: [],
  transformations: ["automatic_mapping_client", "automatic_mapping_manager", "initiator_from_manager",
    "automatic_mapping_practice", "automatic_mapping_tag", "start_date_confirmed"],
};
