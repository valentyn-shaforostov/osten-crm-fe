export const preparePermission = "imports.projects.prepare";
export const executePermission = "imports.projects.execute";
export const clientPreparePermission = "imports.clients.prepare";
export const clientExecutePermission = "imports.clients.execute";
export function canAccessClientImports(hasPermission) {
  return hasPermission("clients.view") && hasPermission(clientPreparePermission);
}
export function canAccessProjectImports(hasPermission) {
  return hasPermission(preparePermission) || hasPermission(executePermission);
}
export const importsPath = "/settings/imports";
export const projectImportsHome = `${importsPath}?kind=projects`;
export const clientImportsPath = `${importsPath}/clients`;
export const uuidPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const pageSize = 20;

export const rowStates = {
  ready: "Готовий", needs_mapping: "Потрібне уточнення", invalid: "Помилка вихідних даних",
  imported: "Створено", already_imported: "Вже існує", skipped: "Виключено",
  failed: "Помилка виконання", conflict: "Конфлікт",
};

export const batchStates = {
  ready: "Готова до підтвердження", needs_mapping: "Потрібне зіставлення", failed: "Помилка вихідних даних",
  confirmed: "Підтверджена", importing: "Виконується", completed: "Завершена",
  partially_completed: "Частково завершена", execution_failed: "Помилка виконання",
};

export const terminal = new Set(["completed", "partially_completed", "execution_failed"]);
export const policies = {
  billable: "Усі оплачувані", non_billable: "Усі неоплачувані",
  individual: "Визначити окремо для кожного рядка", model_default: "Типове значення CRM (оплачувані)",
};

const issueLabels = {
  activity_invalid_field: "Некоректне значення активності",
  activity_quantity_mismatch: "Два формати округленого часу не узгоджуються",
  activity_long_duration: "Тривалість перевищує добу",
  activity_minute_carry: "Зайві хвилини перенесено в години",
  explicitly_omitted: "Значення залишено порожнім",
  possible_work_duplicate: "Потенційний дублікат",
  client_project_conflict: "Проєкт належить іншому клієнту",
  invalid_work_date_or_dst: "Некоректна або неоднозначна дата чи час",
  work_mapping_changed: "Зіставлення змінилося. Перевірте дані",
  inactive_employee: "Неактивний співробітник",
  client_type_discrepancy: "Тип клієнта уточнено за даними файлу та найменуванням",
  client_invalid_field: "Некоректне значення поля",
  client_employee_unresolved: "Потрібно уточнити відповідального",
  client_duplicate: "Потенційний дублікат",
  client_identity_conflict: "Дані клієнта конфліктують із наявними записами",
  client_invalid_advance: "Некоректна історична передплата",
  client_directory_changed: "Дані довідника клієнтів змінилися",
  client_creation_failed: "Не вдалося створити клієнта",
  client_type_unknown: "Не визначено тип клієнта", client_name_invalid: "Некоректна назва клієнта",
  client_ambiguous: "Неоднозначний клієнт", client_responsible_required: "Призначений відповідальний за клієнта недоступний. Змініть або скиньте призначення",
  mapping_ambiguous: "Знайдено кілька відповідників", mapping_not_found: "Відповідник у CRM не знайдено",
  review_inactive_manager: "Керівник проєкту неактивний",
  tag_unmatched: "Тег не знайдено",
  invalid_cell: "Некоректне значення комірки", invalid_external_id: "Некоректний зовнішній ID",
  duplicate_external_id: "Зовнішній ID повторюється", invalid_project_name: "Некоректна назва проєкту",
  invalid_project_date: "Некоректна дата", invalid_project_status: "Невідомий статус проєкту",
  invalid_advance: "Некоректна передплата", missing_relation: "Обов’язкове призначення відсутнє",
  relation_unresolved: "Потрібно зіставити значення", negative_advance: "Від’ємна передплата",
  stage_unmapped: "Вихідну стадію не призначено", access_ignored: "Вихідне значення доступу пропущено",
  billable_unconfirmed: "Потрібно визначити оплачуваність", start_date_unconfirmed: "Потрібно підтвердити дату початку",
  mapping_target_not_found: "Запис CRM не знайдено", mapping_target_inactive: "Запис CRM неактивний",
  tag_practice_mismatch: "Тег належить іншій практиці", tag_requires_practice: "Для тегу потрібна практика",
  external_id_conflict: "Цей зовнішній ID вже пов’язаний з іншими вихідними даними",
  project_creation_failed: "Не вдалося створити проєкт", mapping_changed: "Призначення CRM змінилося",
};

export function issueText(code) {
  return issueLabels[code] || code || "Невідома причина";
}

export function importError(error) {
  const messages = {
    0: "Не вдалося з’єднатися із сервером. Перевірте підключення.",
    400: "Перевірте формат книги, аркуш Sheet1 та заголовки колонок.",
    401: "Сеанс завершився. Увійдіть знову.",
    403: "У вас немає дозволу на цю дію.",
    404: "Партію або запис не знайдено.",
    409: "Операція конфліктує з поточним станом партії.",
    413: "Книга перевищує обмеження імпорту.",
    415: "Виберіть файл XLSX.",
    422: "Сервер відхилив дані. Перевірте введені значення.",
    503: "Сервер тимчасово недоступний.",
  };
  return messages[error?.status] || "Не вдалося виконати запит.";
}

export function fileError(file) {
  if (!file || !/^[^/\\\p{Cc}]+\.xlsx$/iu.test(file.name) || [...file.name].length > 255) return "Виберіть файл XLSX із коректною назвою.";
  if (!file.size) return "Файл порожній.";
  if (file.size > 2 * 1024 * 1024) return "Максимальний розмір файлу — 2 МіБ.";
  return "";
}

export function advanceText(value, currency) {
  return value == null ? "—" : `${new Intl.NumberFormat("uk-UA", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)} ${currency}`;
}

export const importPanel = "min-w-0 space-y-4 p-4 sm:p-6";
export const touch = "min-h-11 max-w-full";
export const linkClass = "font-semibold text-ink underline underline-offset-4";

export const fieldLabels = {
  client: "Клієнт", manager: "Керівник проєкту", initiator: "Ініціатор проєкту",
  practice: "Практика", tag: "Тег", stage: "Стадія",
};



export const clientTypes = { individual: "Фізична особа", sole_proprietor: "ФОП", legal_entity: "Юридична особа" };
export const transformationLabels = {
  automatic_mapping_client: "Клієнта зіставлено автоматично",
  automatic_mapping_manager: "Керівника зіставлено автоматично",
  automatic_mapping_initiator: "Ініціатора зіставлено автоматично",
  automatic_mapping_practice: "Практику зіставлено автоматично",
  automatic_mapping_tag: "Теги зіставлено автоматично",
  initiator_from_manager: "Призначено автоматично",
  automatic_mapping_imported_clients: "Клієнта зіставлено з імпортованою карткою",
  historical_manager_inactive: "Керівник · Неактивний",
  historical_initiator_inactive: "Ініціатор · Неактивний",
  historical_manager_absent: "Керівника не призначено",
  historical_initiator_absent: "Ініціатора не призначено",
  historical_practice_id_absent: "Практику не зазначено",
  historical_tag_ids_absent: "Тегів немає",
  historical_stage_id_absent: "Стадію не визначено",
  historical_end_date_absent: "Дату завершення не зазначено",
  start_date_confirmed: "Дату початку взято з файлу",
  billable_policy_applied: "Застосовано політику оплачуваності",
  stage_left_empty: "Стадію не призначено",
  source_access_ignored: "Вихідне значення доступу пропущено",
};
export const financialNote = "Фінансові дані зберігаються як вихідні дані імпорту. Рахунки та платежі не створюються.";
export const finalRow = (row) => ["imported", "already_imported"].includes(row.status);
export function tagIssues(row) {
  return [...row.errors, ...(row.blocking_issues || [])].filter((issue) => issue.column === "Теги");
}

export function groupSource(value) {
  return typeof value === "string" ? value.trim() || null : null;
}

export function groupMatchesRow(group, row, column) {
  return group.source_value === groupSource(row.source_values[column])
    && (group.field !== "tag" || group.source_practice === groupSource(row.source_values["Практика"]));
}

export function projectImportSummary(rows) {
  if (!rows) return undefined;
  const summary = {
    withoutManager: 0, withoutInitiator: 0, withInactive: 0, unresolvedTags: 0, blockingCount: 0,
    statuses: {}, readyStatuses: {},
  };
  for (const row of rows) {
    summary.withoutManager += Number(!row.draft.manager_id);
    summary.withoutInitiator += Number(!row.draft.initiator_id);
    summary.withInactive += Number(row.transformations.some((code) =>
      ["historical_manager_inactive", "historical_initiator_inactive"].includes(code)));
    summary.unresolvedTags += Number(row.status === "needs_mapping" && tagIssues(row).length > 0);
    if (["invalid", "needs_mapping", "conflict"].includes(row.status)) {
      summary.blockingCount += row.errors.length + (row.blocking_issues?.length || 0);
    }
    const status = row.draft.status;
    if (status) {
      summary.statuses[status] = (summary.statuses[status] || 0) + 1;
      if (row.status === "ready") summary.readyStatuses[status] = (summary.readyStatuses[status] || 0) + 1;
    }
  }
  return summary;
}


export const workPreparePermission = "imports.tasks_events.prepare";
export const workExecutePermission = "imports.tasks_events.execute";
export const workImportsPath = `${importsPath}/tasks-events`;

export function canAccessWorkImports(hasPermission) {
  return [workPreparePermission, "clients.view", "projects.view", "tasks.create", "events.create", "tasks.assign", "events.assign"]
    .every((permission) => hasPermission(permission));
}
