const resourceLabels = {
  imports: "Імпорт даних",
  users: "Співробітники", roles: "Ролі", permissions: "Права доступу",
  clients: "Клієнти", leads: "Потенційні клієнти", projects: "Проєкти",
  cases: "Справи",
  invoices: "Рахунки та фінанси", finance: "Фінанси", finances: "Фінанси", payments: "Оплати",
  expenses: "Витрати", expense_categories: "Категорії витрат",
  tasks: "Завдання", events: "Події", calendar: "Календар",
  activities: "Активності", time_entries: "Облік робочого часу",
  dashboard: "Головна сторінка", reports: "Звіти", settings: "Налаштування",
  project_practices: "Практики проєктів", project_stages: "Стадії проєктів",
  lead_stages: "Етапи потенційних клієнтів", event_types: "Типи подій",
};
const actionLabels = {
  "clients.prepare": "Підготовка імпорту клієнтів",
  "clients.execute": "Виконання імпорту клієнтів",
  "projects.prepare": "Підготовка імпорту проєктів",
  "projects.execute": "Виконання імпорту проєктів",
  "activities.prepare": "Підготовка імпорту активностей",
  "activities.execute": "Виконання імпорту активностей",
  "tasks_events.prepare": "Підготовка імпорту завдань і подій",
  "tasks_events.execute": "Виконання імпорту завдань і подій",
  "time.view_own": "Перегляд звітів про власний час",
  "time.view_all": "Перегляд звітів про час усіх співробітників",
  "employees.view": "Перегляд звітів про співробітників",
  "projects.view": "Перегляд звітів про проєкти",
  "events.view": "Перегляд звітів про події",
  "leads.view": "Перегляд звітів про потенційних клієнтів",
  "finances.view": "Перегляд фінансових звітів",
  "debts.view": "Перегляд заборгованості",
  view: "Перегляд", create: "Створення", update: "Редагування",
  edit: "Редагування", delete: "Видалення",
  archive: "Архівування", restore: "Відновлення", manage: "Управління",
  manage_catalogs: "Керування практиками, тегами та стадіями",
  change_stage: "Зміна етапу", change_status: "Зміна статусу", assign: "Призначення відповідального", convert: "Конвертація",
  view_all: "Перегляд усіх", comment: "Коментування", manage_comments: "Керування коментарями", manage_checklist: "Керування чек-листом", track_time: "Облік часу",
  view_own: "Перегляд власних", view_team: "Перегляд команди",
  export: "Експорт", approve: "Погодження", issue: "Виставлення",
  export_internal: "Експорт внутрішніх звітів", export_client: "Експорт клієнтських звітів",
  update_own: "Редагування власних записів часу", delete_own: "Видалення власних записів часу",
  manage_all: "Керування записами часу всіх співробітників",
  reschedule: "Перенесення подій", void: "Анулювання",
  record_payment: "Реєстрація оплат", manage_roles: "Керування ролями",
};

const specificLabels = {
  "expenses.company.view": "Перегляд витрат компанії",
  "expenses.company.create": "Створення витрат компанії",
  "expenses.company.update": "Редагування витрат компанії",
  "expenses.company.void": "Анулювання витрат компанії",
  "expenses.project.view": "Перегляд витрат проєктів",
  "expenses.project.create": "Створення витрат проєктів",
  "expenses.project.update": "Редагування витрат проєктів",
  "expenses.project.void": "Анулювання витрат проєктів",
  "finances.company.view": "Перегляд фінансів компанії",
  "finances.project.view": "Перегляд фінансів проєктів",
  "events.manage_catalogs": "Керування типами подій",
  "leads.manage_catalogs": "Керування етапами потенційних клієнтів",
};

export function permissionCode(permission) {
  if (typeof permission === "string") return permission;
  return permission?.code ?? permission?.permission_code ?? permission?.key ?? permission?.slug ?? permission?.permission?.code;
}

export function permissionLabel(permission) {
  const code = permissionCode(permission);
  if (!code) return permission?.name || "Право доступу";
  const [resource, ...actionParts] = code.split(".");
  const resourceLabel = resourceLabels[resource];
  const actionLabel = specificLabels[code] || actionLabels[actionParts.join(".")];
  return permission?.name || (resourceLabel && actionLabel ? `${resourceLabel}: ${actionLabel}` : code);
}

export function groupPermissions(permissions = []) {
  return permissions.reduce((groups, permission) => {
    const code = permissionCode(permission);
    if (!code) return groups;
    const [resource, ...actionParts] = code.split(".");
    const action = actionParts.join(".");
    const key = resource || "other";
    const label = resourceLabels[key] || permission?.resource_name || `Ресурс «${key}»`;
    if (!groups[key]) groups[key] = { key, label, permissions: [] };
    groups[key].permissions.push({
      ...((typeof permission === "object" && permission) || {}), code,
      label: permission?.name || specificLabels[code] || (resourceLabels[key] && actionLabels[action]) || code,
    });
    return groups;
  }, Object.create(null));
}
