export const clientRowStates = {
  ready: "Готовий", needs_mapping: "Потрібне уточнення", invalid: "Помилка вихідних даних",
  imported: "Імпортовано", already_imported: "Уже імпортовано", skipped: "Виключено",
  failed: "Помилка виконання", conflict: "Конфлікт",
};

export const clientActions = {
  create: "Буде створено", link: "Наявний клієнт", already_imported: "Уже імпортовано",
  merge: "Спільна картка", skip: "Виключено", review: "Потрібне уточнення",
};

export function clientRowIssues(row) {
  const seen = new Set();
  return [...(row.blocking_issues ?? []), ...row.errors, ...row.warnings].filter(({ code, column }) => {
    const key = JSON.stringify([code, column]);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function rowResponsible(row) {
  if (row.draft.profile.responsible_user_id) {
    const sourceName = row.override?.responsible_user_id ? null : row.source_values["Відповідальний за клієнта"];
    return sourceName || row.draft.profile.responsible_user_id;
  }
  return row.blocking_issues?.some(({ code }) => code === "client_employee_unresolved") ? "Потрібне уточнення" : "Не призначено";
}
