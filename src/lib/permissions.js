const resourceLabels = { users: "Співробітники", roles: "Ролі", clients: "Клієнти", leads: "Потенційні клієнти", projects: "Проєкти", invoices: "Рахунки та фінанси", tasks: "Завдання", events: "Події" };
const actionLabels = {
  view: "Перегляд", create: "Створення", update: "Редагування",
  archive: "Архівування", restore: "Відновлення", manage: "Управління",
  manage_catalogs: "Керування практиками, тегами та стадіями",
  change_stage: "Зміна етапу", change_status: "Зміна статусу", assign: "Призначення відповідального", convert: "Конвертація",
  view_all: "Перегляд усіх", comment: "Коментування", manage_comments: "Керування коментарями", manage_checklist: "Керування чек-листом", track_time: "Облік часу",
};

export function permissionCode(permission) {
  if (typeof permission === "string") return permission;
  return permission?.code ?? permission?.permission_code ?? permission?.key ?? permission?.slug ?? permission?.permission?.code;
}

export function groupPermissions(permissions = []) {
  return permissions.reduce((groups, permission) => {
    const code = permissionCode(permission);
    if (!code) return groups;
    const [resource, ...actionParts] = code.split(".");
    const action = actionParts.join(".");
    const key = resource || "other";
    if (!groups[key]) groups[key] = { key, label: resourceLabels[key] || permission?.resource_name || key, permissions: [] };
    groups[key].permissions.push({
      ...((typeof permission === "object" && permission) || {}), code,
      label: permission?.name || actionLabels[action] || action || code,
    });
    return groups;
  }, {});
}
