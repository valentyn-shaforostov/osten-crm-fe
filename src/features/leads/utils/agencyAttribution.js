export const attributionFields = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
export const attributionOperators = { equals: "Дорівнює", starts_with: "Починається з", contains: "Містить" };

export function attributionForm(config) {
  return {
    fallback_agency_id: config?.fallback_agency_id ?? "",
    rules: (config?.rules ?? []).map(({ agency_id, field, operator, pattern, priority, is_active }) => ({ agency_id, field, operator, pattern, priority, is_active })),
  };
}

export function attributionErrors(form, agencies) {
  const errors = {};
  const active = (id) => agencies.some((agency) => agency.id === id && agency.is_active === true);
  if (!active(form.fallback_agency_id)) errors.fallback_agency_id = "Виберіть активного резервного таргетолога";
  if (form.rules.length > 200) errors.rules = "Дозволено не більше 200 правил";
  const priorities = form.rules.map((rule) => Number(rule.priority));
  form.rules.forEach((rule, index) => {
    const messages = [];
    if (!agencies.some((agency) => agency.id === rule.agency_id) || (rule.is_active && !active(rule.agency_id))) messages.push("Виберіть таргетолога (для увімкненого правила — активного)");
    if (!attributionFields.includes(rule.field)) messages.push("Виберіть UTM-поле");
    if (!Object.hasOwn(attributionOperators, rule.operator)) messages.push("Виберіть оператор");
    if (!rule.pattern?.trim() || rule.pattern.length > 255) messages.push("Шаблон має містити від 1 до 255 символів");
    const priority = priorities[index];
    if (String(rule.priority).trim() === "" || !Number.isSafeInteger(priority) || priority < 0) messages.push("Пріоритет — невід’ємне ціле число");
    else if (priorities.some((value, i) => i !== index && value === priority)) messages.push("Пріоритет має бути унікальним");
    if (messages.length) errors[index] = messages.join(". ");
  });
  return errors;
}
