const resourceLabels = {
  users: "Співробітники", roles: "Ролі", permissions: "Права доступу",
  clients: "Клієнти", leads: "Потенційні клієнти", projects: "Проєкти",
  cases: "Справи",
  invoices: "Рахунки та фінанси", finance: "Фінанси", payments: "Оплати",
  tasks: "Завдання", events: "Події", calendar: "Календар",
  activities: "Активності", time_entries: "Облік робочого часу",
  dashboard: "Головна сторінка", reports: "Звіти", settings: "Налаштування",
  project_practices: "Практики проєктів", project_stages: "Стадії проєктів",
  lead_stages: "Етапи потенційних клієнтів", event_types: "Типи подій",
};
const actionLabels = {
  view: "Перегляд", create: "Створення", update: "Редагування",
  edit: "Редагування", delete: "Видалення",
  archive: "Архівування", restore: "Відновлення", manage: "Управління",
  manage_catalogs: "Керування практиками, тегами та стадіями",
  change_stage: "Зміна етапу", change_status: "Зміна статусу", assign: "Призначення відповідального", convert: "Конвертація",
  view_all: "Перегляд усіх", comment: "Коментування", manage_comments: "Керування коментарями", manage_checklist: "Керування чек-листом", track_time: "Облік часу",
  view_own: "Перегляд власних", view_team: "Перегляд команди",
  export: "Експорт", approve: "Погодження", issue: "Виставлення",
  record_payment: "Реєстрація оплат", manage_roles: "Керування ролями",
};

export function permissionCode(permission) {
  if (typeof permission === "string") return permission;
  return permission?.code ?? permission?.permission_code ?? permission?.key ?? permission?.slug ?? permission?.permission?.code;
}

export function permissionLabel(permission) {
  if (typeof permission === "object" && permission?.name) return permission.name;
  const code = permissionCode(permission);
  if (!code) return "Право доступу";
  const [resource, ...actionParts] = code.split(".");
  const action = actionParts.join(".");
  const resourceLabel = resourceLabels[resource];
  const actionLabel = actionLabels[action];
  if (resourceLabel && actionLabel) return `${resourceLabel}: ${actionLabel}`;
  if (actionLabel) return actionLabel;
  if (resourceLabel) return `${resourceLabel}: додаткове право доступу`;
  return "Додаткове право доступу";
}

export function groupPermissions(permissions = []) {
  return permissions.reduce((groups, permission) => {
    const code = permissionCode(permission);
    if (!code) return groups;
    const [resource, ...actionParts] = code.split(".");
    const action = actionParts.join(".");
    const key = resource || "other";
    if (!groups[key]) groups[key] = { key, label: resourceLabels[key] || (/[Ѐ-ӿ]/.test(permission?.resource_name || "") ? permission.resource_name : "Інші права"), permissions: [] };
    groups[key].permissions.push({
      ...((typeof permission === "object" && permission) || {}), code,
      label: permission?.name || actionLabels[action] || "Додаткове право доступу",
    });
    return groups;
  }, {});
}
